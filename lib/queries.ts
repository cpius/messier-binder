import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";
import { db, isDbConfigured } from "./db";
import { images, likes, users, type Image, type User } from "./schema";
import {
  getCatalogue,
  type BinderObject,
  type CatalogueId,
} from "./catalogue";

/** An image plus the like state the current viewer needs to see. */
export interface BinderImage extends Image {
  likeCount: number;
  /** Whether the person looking has already liked it. */
  likedByViewer: boolean;
}

/** A grid cell: the catalogue entry plus whichever image was picked for it. */
export interface BinderCell {
  object: BinderObject;
  selected: BinderImage | null;
  /** Every image of this object, selected first. Small enough to ship with
   *  the page, which saves a round trip when the modal opens. */
  all: BinderImage[];
  imageCount: number;
}

/**
 * Attach like counts and the viewer's own likes in two queries for the whole
 * binder, rather than per image. Both are skipped when there is nothing to
 * look up - `inArray` with an empty list is not valid SQL.
 */
async function withLikes(
  rows: Image[],
  viewerId: string | null,
): Promise<BinderImage[]> {
  if (!db || rows.length === 0) {
    return rows.map((r) => ({ ...r, likeCount: 0, likedByViewer: false }));
  }

  const ids = rows.map((r) => r.id);

  const counts = await db
    .select({ imageId: likes.imageId, n: sql<number>`count(*)::int` })
    .from(likes)
    .where(inArray(likes.imageId, ids))
    .groupBy(likes.imageId);

  const mine = viewerId
    ? await db
        .select({ imageId: likes.imageId })
        .from(likes)
        .where(and(eq(likes.userId, viewerId), inArray(likes.imageId, ids)))
    : [];

  const countBy = new Map(counts.map((c) => [c.imageId, Number(c.n)]));
  const liked = new Set(mine.map((m) => m.imageId));

  return rows.map((r) => ({
    ...r,
    likeCount: countBy.get(r.id) ?? 0,
    likedByViewer: liked.has(r.id),
  }));
}

export async function getUserByUsername(
  username: string,
): Promise<User | null> {
  if (!db) return null;
  // Matches the unique index, which is on lower(username).
  const rows = await db
    .select()
    .from(users)
    .where(sql`lower(${users.username}) = ${username.toLowerCase()}`)
    .limit(1);
  return rows[0] ?? null;
}

/**
 * The full 110-cell binder for one user.
 *
 * Always returns all 110 cells in catalogue order - objects with no image yet
 * come back with `selected: null` and render as whitespace. Before Neon is
 * configured this yields an empty binder rather than failing, so the grid is
 * still viewable.
 */
export async function getBinder(
  userId: string | null,
  viewerId: string | null = null,
  catalogue: CatalogueId = "messier",
): Promise<BinderCell[]> {
  const objects = getCatalogue(catalogue).objects;
  if (!isDbConfigured || !db || !userId) {
    return objects.map((object) => ({
      object,
      selected: null,
      all: [],
      imageCount: 0,
    }));
  }

  const raw = await db
    .select()
    .from(images)
    .where(
      and(eq(images.userId, userId), eq(images.catalogue, catalogue)),
    )
    .orderBy(desc(images.isSelected), desc(images.capturedAt));

  const rows = await withLikes(raw, viewerId);

  const byObject = new Map<number, BinderImage[]>();
  for (const row of rows) {
    const list = byObject.get(row.objectId);
    if (list) list.push(row);
    else byObject.set(row.objectId, [row]);
  }

  return objects.map((object) => {
    const list = byObject.get(object.id) ?? [];
    // Ordered selected-first above, so falling back to [0] gives a sensible
    // cover image even when nothing has been explicitly chosen.
    const selected = list.find((i) => i.isSelected) ?? list[0] ?? null;
    return { object, selected, all: list, imageCount: list.length };
  });
}

/** Every image a user has of one object, selected first. */
export async function getObjectImages(
  userId: string,
  catalogue: CatalogueId,
  objectId: number,
): Promise<Image[]> {
  if (!db) return [];
  return db
    .select()
    .from(images)
    .where(
      and(
        eq(images.userId, userId),
        eq(images.catalogue, catalogue),
        eq(images.objectId, objectId),
      ),
    )
    .orderBy(desc(images.isSelected), desc(images.capturedAt), asc(images.id));
}

/** How many of the 110 the user has at least one image of. */
export function countCompleted(cells: BinderCell[]): number {
  return cells.filter((c) => c.imageCount > 0).length;
}

export interface LeaderboardRow {
  id: string;
  username: string | null;
  name: string | null;
  avatar: string | null;
  /** Distinct catalogue objects with at least one image. */
  completed: number;
  /** Total images uploaded, which can exceed `completed`. */
  uploads: number;
}

/**
 * Binders ranked by how much of the catalogue they cover.
 *
 * Ranking is on distinct objects, not image count: someone with thirty shots
 * of Orion has not covered more of the catalogue than someone with thirty
 * different objects. Ties break on who joined first, so a later arrival does
 * not leapfrog an equal score.
 *
 * Accounts with nothing uploaded are left out rather than filling the table
 * with zeroes.
 */
export async function getLeaderboard(
  catalogue: CatalogueId = "messier",
  limit = 100,
): Promise<LeaderboardRow[]> {
  if (!db) return [];

  return db
    .select({
      id: users.id,
      username: users.username,
      name: users.name,
      avatar: users.image,
      completed: sql<number>`count(distinct ${images.objectId})::int`,
      uploads: sql<number>`count(${images.id})::int`,
    })
    .from(users)
    .innerJoin(
      images,
      and(eq(images.userId, users.id), eq(images.catalogue, catalogue)),
    )
    .groupBy(users.id, users.username, users.name, users.image, users.createdAt)
    .orderBy(
      desc(sql`count(distinct ${images.objectId})`),
      asc(users.createdAt),
    )
    .limit(limit);
}
