import { NextResponse } from "next/server";
import sharp from "sharp";
import { z } from "zod";
import { and, eq } from "drizzle-orm";
import { requireUser } from "@/lib/auth";
import { requireDb } from "@/lib/db";
import { images } from "@/lib/schema";
import {
  getObjectBuffer,
  putObject,
  deleteObject,
  headObjectSize,
} from "@/lib/storage";
import { MAX_UPLOAD_BYTES, MAX_PIXELS, formatBytes } from "@/lib/limits";
import { thumbKey as buildThumbKey } from "@/lib/images";
import { isValidObjectId, parseCatalogue } from "@/lib/catalogue";

export const runtime = "nodejs";
// Thumbnailing a large stacked export can take a little while.
export const maxDuration = 60;

const THUMB_PX = 600;

/** Empty strings from unfilled form fields become null rather than "". */
const optionalText = z
  .string()
  .trim()
  .max(500)
  .optional()
  .transform((v) => (v ? v : null));

const optionalNumber = z
  .union([z.number(), z.string()])
  .optional()
  .transform((v) => {
    if (v === undefined || v === "") return null;
    const n = typeof v === "number" ? v : Number(v);
    return Number.isFinite(n) ? n : null;
  });

const Body = z.object({
  imageId: z.string().uuid(),
  catalogue: z.enum(["messier", "solar"]).default("messier"),
  objectId: z.number().int().positive(),
  storageKey: z.string().min(1),
  makeSelected: z.boolean().optional().default(false),

  capturedAt: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional()
    .nullable()
    .or(z.literal("").transform(() => null)),
  location: optionalText,
  telescope: optionalText,
  camera: optionalText,
  mount: optionalText,
  filters: optionalText,
  isoOrGain: optionalText,
  processingSoftware: optionalText,
  notes: optionalText,
  focalLengthMm: optionalNumber,
  apertureMm: optionalNumber,
  subExposureSec: optionalNumber,
  frameCount: optionalNumber,
  totalIntegrationMin: optionalNumber,
});

/**
 * Called after the browser has PUT the original to R2. Generates the grid
 * thumbnail server-side and records the row.
 *
 * Thumbnails are made here rather than in the browser so the grid gets a
 * proper downscale - canvas resizing mangles the fine detail that matters in
 * deep-sky images.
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
  const input = parsed.data;
  const catalogue = parseCatalogue(input.catalogue);
  if (!isValidObjectId(catalogue, input.objectId)) {
    return NextResponse.json(
      { error: `No object ${input.objectId} in the ${catalogue} catalogue.` },
      { status: 400 },
    );
  }

  // The key is built server-side at presign time and embeds the user id, so
  // reject anything that does not belong to the caller.
  if (!input.storageKey.startsWith(`u/${user.id}/`)) {
    return NextResponse.json({ error: "Invalid storage key" }, { status: 403 });
  }

  const db = requireDb();

  let thumb: string | null = null;
  let width: number | null = null;
  let height: number | null = null;
  let byteSize: number | null = null;

  try {
    // Check the size before pulling the object in. The presigned URL binds
    // Content-Length so this should already hold, but reading first and
    // asking questions afterwards would mean a huge object is in memory
    // before anything can reject it.
    const stored = await headObjectSize(input.storageKey);
    if (stored !== null && stored > MAX_UPLOAD_BYTES) {
      throw new Error(
        `Image is ${formatBytes(stored)}, over the ${formatBytes(MAX_UPLOAD_BYTES)} limit.`,
      );
    }

    const original = await getObjectBuffer(input.storageKey);
    byteSize = original.byteLength;
    if (byteSize > MAX_UPLOAD_BYTES) {
      throw new Error(
        `Image is ${formatBytes(byteSize)}, over the ${formatBytes(MAX_UPLOAD_BYTES)} limit.`,
      );
    }

    // limitInputPixels guards the decode itself: a few hundred KB of PNG can
    // expand to gigapixels and exhaust the function's memory. File size alone
    // does not bound that.
    const opts = { limitInputPixels: MAX_PIXELS } as const;

    const meta = await sharp(original, opts).metadata();
    width = meta.width ?? null;
    height = meta.height ?? null;

    const thumbBuf = await sharp(original, opts)
      .rotate() // honour EXIF orientation before resizing
      .resize(THUMB_PX, THUMB_PX, { fit: "cover", position: "centre" })
      .webp({ quality: 82 })
      .toBuffer();

    thumb = buildThumbKey(user.id, catalogue, input.objectId, input.imageId);
    await putObject(thumb, thumbBuf, "image/webp");
  } catch (e) {
    // The original is already in the bucket; leaving it there orphaned would
    // quietly consume storage, so clean up before reporting failure.
    await deleteObject(input.storageKey).catch(() => {});
    return NextResponse.json(
      {
        error: `Could not process image: ${
          e instanceof Error ? e.message : "unknown error"
        }`,
      },
      { status: 400 },
    );
  }

  try {
    // First image of an object becomes the selected one automatically.
    const existing = await db
      .select({ id: images.id })
      .from(images)
      .where(
        and(
          eq(images.userId, user.id),
          eq(images.catalogue, catalogue),
          eq(images.objectId, input.objectId),
          eq(images.isSelected, true),
        ),
      )
      .limit(1);

    const shouldSelect = input.makeSelected || existing.length === 0;

    if (input.makeSelected && existing.length > 0) {
      // Only one selected row per object is allowed, so clear the old one
      // before claiming the slot.
      await db
        .update(images)
        .set({ isSelected: false })
        .where(
          and(
            eq(images.userId, user.id),
            eq(images.catalogue, catalogue),
            eq(images.objectId, input.objectId),
            eq(images.isSelected, true),
          ),
        );
    }

    const [row] = await db
      .insert(images)
      .values({
        id: input.imageId,
        userId: user.id,
        catalogue,
        objectId: input.objectId,
        storageKey: input.storageKey,
        thumbKey: thumb,
        width,
        height,
        byteSize,
        isSelected: shouldSelect,
        capturedAt: input.capturedAt || null,
        location: input.location,
        telescope: input.telescope,
        camera: input.camera,
        mount: input.mount,
        filters: input.filters,
        isoOrGain: input.isoOrGain,
        processingSoftware: input.processingSoftware,
        notes: input.notes,
        focalLengthMm: input.focalLengthMm,
        apertureMm: input.apertureMm,
        subExposureSec: input.subExposureSec,
        frameCount: input.frameCount,
        totalIntegrationMin: input.totalIntegrationMin,
      })
      .returning();

    return NextResponse.json({ image: row }, { status: 201 });
  } catch (e) {
    await deleteObject(input.storageKey).catch(() => {});
    if (thumb) await deleteObject(thumb).catch(() => {});
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Could not save image" },
      { status: 500 },
    );
  }
}
