import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { and, eq, gte, sql } from "drizzle-orm";
import { requireUser } from "@/lib/auth";
import { requireDb } from "@/lib/db";
import { images } from "@/lib/schema";
import { presignUpload } from "@/lib/storage";
import { originalKey } from "@/lib/images";
import { isValidObjectId, parseCatalogue } from "@/lib/catalogue";
import {
  ACCEPTED_TYPES,
  MAX_UPLOAD_BYTES,
  MAX_STORAGE_PER_USER,
  MAX_IMAGES_PER_OBJECT,
  MAX_UPLOADS_PER_DAY,
  formatBytes,
} from "@/lib/limits";

const Body = z.object({
  catalogue: z.enum(["messier", "solar"]).default("messier"),
  objectId: z.number().int().positive(),
  contentType: z
    .string()
    .refine((t) => (ACCEPTED_TYPES as readonly string[]).includes(t), {
      message: `Unsupported type. Accepted: ${ACCEPTED_TYPES.join(", ")}`,
    }),
  // Required: the signature binds this value, so it cannot be guessed at.
  byteSize: z.number().int().positive().max(MAX_UPLOAD_BYTES, {
    message: `Images are limited to ${formatBytes(MAX_UPLOAD_BYTES)}.`,
  }),
});

/**
 * Hands back a short-lived presigned PUT so the browser uploads straight to
 * R2. Nothing large ever passes through this function.
 *
 * All the quota checks happen here rather than at finalize, so a rejected
 * upload never reaches storage in the first place.
 */
export async function POST(req: Request) {
  let user;
  try {
    user = await requireUser();
  } catch {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }

  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid request" },
      { status: 400 },
    );
  }

  const { contentType, byteSize } = parsed.data;
  const catalogue = parseCatalogue(parsed.data.catalogue);
  const objectId = parsed.data.objectId;

  // Range depends on the catalogue, so it cannot be a static zod bound.
  if (!isValidObjectId(catalogue, objectId)) {
    return NextResponse.json(
      { error: `No object ${objectId} in the ${catalogue} catalogue.` },
      { status: 400 },
    );
  }
  const db = requireDb();

  const [usage] = await db
    .select({
      // byte_size is null until an upload is finalised; treat that as zero
      // rather than letting it swallow the whole sum.
      stored: sql<number>`coalesce(sum(coalesce(${images.byteSize}, 0)), 0)::bigint`,
      total: sql<number>`count(*)::int`,
    })
    .from(images)
    .where(eq(images.userId, user.id));

  const stored = Number(usage?.stored ?? 0);
  if (stored + byteSize > MAX_STORAGE_PER_USER) {
    return NextResponse.json(
      {
        error: `That would exceed your ${formatBytes(
          MAX_STORAGE_PER_USER,
        )} of storage. You are using ${formatBytes(stored)}. Remove some images first.`,
      },
      { status: 413 },
    );
  }

  const [perObject] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(images)
    .where(
      and(
        eq(images.userId, user.id),
        eq(images.catalogue, catalogue),
        eq(images.objectId, objectId),
      ),
    );

  if ((perObject?.n ?? 0) >= MAX_IMAGES_PER_OBJECT) {
    return NextResponse.json(
      {
        error: `You already have ${MAX_IMAGES_PER_OBJECT} images of that object, which is the limit.`,
      },
      { status: 429 },
    );
  }

  const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const [recent] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(images)
    .where(and(eq(images.userId, user.id), gte(images.createdAt, since)));

  if ((recent?.n ?? 0) >= MAX_UPLOADS_PER_DAY) {
    return NextResponse.json(
      {
        error: `You have uploaded ${MAX_UPLOADS_PER_DAY} images in the last 24 hours, which is the limit. Try again later.`,
      },
      { status: 429 },
    );
  }

  const imageId = randomUUID();
  const key = originalKey(user.id, catalogue, objectId, imageId);

  try {
    const uploadUrl = await presignUpload(key, contentType, byteSize);
    return NextResponse.json({ imageId, key, uploadUrl });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Could not presign upload" },
      { status: 500 },
    );
  }
}
