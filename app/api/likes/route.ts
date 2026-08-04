import { NextResponse } from "next/server";
import { z } from "zod";
import { and, eq, sql } from "drizzle-orm";
import { requireUser } from "@/lib/auth";
import { requireDb } from "@/lib/db";
import { images, likes } from "@/lib/schema";

const Body = z.object({ imageId: z.string().uuid() });

async function parse(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return null;
  return parsed.data.imageId;
}

async function likeCount(imageId: string): Promise<number> {
  const db = requireDb();
  const [row] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(likes)
    .where(eq(likes.imageId, imageId));
  return Number(row?.n ?? 0);
}

/** Like an image. Idempotent: liking twice leaves one row, not two. */
export async function POST(req: Request) {
  let user;
  try {
    user = await requireUser();
  } catch {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }

  const imageId = await parse(req);
  if (!imageId) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const db = requireDb();

  // Confirm the image exists rather than relying on the foreign key to throw,
  // so a missing one reads as 404 instead of a 500.
  const [image] = await db
    .select({ id: images.id })
    .from(images)
    .where(eq(images.id, imageId))
    .limit(1);
  if (!image) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  await db
    .insert(likes)
    .values({ imageId, userId: user.id })
    .onConflictDoNothing();

  return NextResponse.json({ liked: true, likeCount: await likeCount(imageId) });
}

/** Remove a like. Also idempotent - unliking something you never liked is fine. */
export async function DELETE(req: Request) {
  let user;
  try {
    user = await requireUser();
  } catch {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }

  const imageId = await parse(req);
  if (!imageId) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const db = requireDb();
  await db
    .delete(likes)
    .where(and(eq(likes.imageId, imageId), eq(likes.userId, user.id)));

  return NextResponse.json({
    liked: false,
    likeCount: await likeCount(imageId),
  });
}
