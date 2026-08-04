import { and, asc, desc, eq, sql } from "drizzle-orm";
import { db, isDbConfigured } from "./db";
import { images, users, type Image, type User } from "./schema";
import { MESSIER_OBJECTS, type MessierObject } from "./messier";

/** A grid cell: the catalogue entry plus whichever image was picked for it. */
export interface BinderCell {
  object: MessierObject;
  selected: Image | null;
  /** Every image of this object, selected first. Small enough to ship with
   *  the page, which saves a round trip when the modal opens. */
  all: Image[];
  imageCount: number;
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
export async function getBinder(userId: string | null): Promise<BinderCell[]> {
  if (!isDbConfigured || !db || !userId) {
    return MESSIER_OBJECTS.map((object) => ({
      object,
      selected: null,
      all: [],
      imageCount: 0,
    }));
  }

  const rows = await db
    .select()
    .from(images)
    .where(eq(images.userId, userId))
    .orderBy(desc(images.isSelected), desc(images.capturedAt));

  const byObject = new Map<number, Image[]>();
  for (const row of rows) {
    const list = byObject.get(row.messierId);
    if (list) list.push(row);
    else byObject.set(row.messierId, [row]);
  }

  return MESSIER_OBJECTS.map((object) => {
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
  messierId: number,
): Promise<Image[]> {
  if (!db) return [];
  return db
    .select()
    .from(images)
    .where(and(eq(images.userId, userId), eq(images.messierId, messierId)))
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
export async function getLeaderboard(limit = 100): Promise<LeaderboardRow[]> {
  if (!db) return [];

  return db
    .select({
      id: users.id,
      username: users.username,
      name: users.name,
      avatar: users.image,
      completed: sql<number>`count(distinct ${images.messierId})::int`,
      uploads: sql<number>`count(${images.id})::int`,
    })
    .from(users)
    .innerJoin(images, eq(images.userId, users.id))
    .groupBy(users.id, users.username, users.name, users.image, users.createdAt)
    .orderBy(
      desc(sql`count(distinct ${images.messierId})`),
      asc(users.createdAt),
    )
    .limit(limit);
}
