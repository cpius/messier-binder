import { NextResponse } from "next/server";
import { and, eq, ne } from "drizzle-orm";
import { requireUser } from "@/lib/auth";
import { requireDb } from "@/lib/db";
import { images } from "@/lib/schema";
import { deleteObject } from "@/lib/storage";

async function loadOwned(userId: string, id: string) {
  const db = requireDb();
  const rows = await db
    .select()
    .from(images)
    .where(and(eq(images.id, id), eq(images.userId, userId)))
    .limit(1);
  return rows[0] ?? null;
}

/** Promote this image to be the one shown on the binder grid. */
export async function PATCH(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;

  let user;
  try {
    user = await requireUser();
  } catch {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }

  const image = await loadOwned(user.id, id);
  if (!image) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const db = requireDb();

  // Clear the current holder first - the partial unique index permits only
  // one selected row per object, so both statements cannot overlap.
  await db
    .update(images)
    .set({ isSelected: false })
    .where(
      and(
        eq(images.userId, user.id),
        eq(images.catalogue, image.catalogue),
        eq(images.objectId, image.objectId),
        ne(images.id, id),
      ),
    );

  const [row] = await db
    .update(images)
    .set({ isSelected: true })
    .where(eq(images.id, id))
    .returning();

  return NextResponse.json({ image: row });
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;

  let user;
  try {
    user = await requireUser();
  } catch {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }

  const image = await loadOwned(user.id, id);
  if (!image) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const db = requireDb();
  await db.delete(images).where(eq(images.id, id));

  // Storage cleanup is best-effort: the row is gone either way, and a stray
  // object is cheaper than a failed delete that leaves a dangling row.
  await deleteObject(image.storageKey).catch(() => {});
  if (image.thumbKey) await deleteObject(image.thumbKey).catch(() => {});

  return NextResponse.json({ ok: true });
}
