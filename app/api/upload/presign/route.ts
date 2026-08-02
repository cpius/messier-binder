import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { presignUpload } from "@/lib/storage";
import { originalKey } from "@/lib/images";

const ACCEPTED = ["image/jpeg", "image/png", "image/webp", "image/tiff"];

const Body = z.object({
  messierId: z.number().int().min(1).max(110),
  contentType: z.string().refine((t) => ACCEPTED.includes(t), {
    message: `Unsupported type. Accepted: ${ACCEPTED.join(", ")}`,
  }),
});

/**
 * Hands back a short-lived presigned PUT so the browser uploads straight to
 * R2. Nothing large ever passes through this function.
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

  const { messierId, contentType } = parsed.data;
  const imageId = randomUUID();
  const key = originalKey(user.id, messierId, imageId);

  try {
    const uploadUrl = await presignUpload(key, contentType);
    return NextResponse.json({ imageId, key, uploadUrl });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Could not presign upload" },
      { status: 500 },
    );
  }
}
