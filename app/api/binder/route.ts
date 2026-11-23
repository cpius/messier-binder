import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  countCompleted,
  getBinder,
  getUserByUsername,
  type BinderImage,
} from "@/lib/queries";
import { CATALOGUE_IDS, isValidObjectId, type CatalogueId } from "@/lib/catalogue";
import { publicUrl } from "@/lib/images";

/**
 * A binder as JSON, for AI agents (see /api/ai).
 *
 * The same data the binder page renders, minus the storage internals. With no
 * `username` it is the caller's own binder, which needs an AI key or a
 * session; with one it is that person's public binder, readable by anyone,
 * exactly as /u/<username> is.
 */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const params = url.searchParams;

  const rawCatalogue = params.get("catalogue") ?? "messier";
  if (!(CATALOGUE_IDS as string[]).includes(rawCatalogue)) {
    return NextResponse.json(
      { error: `catalogue must be one of: ${CATALOGUE_IDS.join(", ")}` },
      { status: 400 },
    );
  }
  const catalogue = rawCatalogue as CatalogueId;

  let objectId: number | null = null;
  const rawObject = params.get("object");
  if (rawObject !== null) {
    objectId = Number(rawObject);
    if (!isValidObjectId(catalogue, objectId)) {
      return NextResponse.json(
        { error: `No object ${rawObject} in the ${catalogue} catalogue.` },
        { status: 400 },
      );
    }
  }

  const viewer = await getCurrentUser();
  const username = params.get("username");

  const owner = username ? await getUserByUsername(username) : viewer;
  if (!owner) {
    return username
      ? NextResponse.json({ error: "No such user" }, { status: 404 })
      : NextResponse.json(
          {
            error:
              "Send the owner's AI key as `Authorization: Bearer <key>`, or pass ?username= to read a public binder.",
          },
          { status: 401 },
        );
  }

  const cells = await getBinder(owner.id, viewer?.id ?? null, catalogue);
  const shown = objectId === null ? cells : cells.filter((c) => c.object.id === objectId);

  return NextResponse.json({
    owner: {
      username: owner.username,
      name: owner.name,
      isYou: viewer?.id === owner.id,
      url: owner.username ? `${url.origin}/u/${owner.username}?c=${catalogue}` : null,
    },
    catalogue,
    completed: countCompleted(cells),
    total: cells.length,
    objects: shown.map((c) => ({
      id: c.object.id,
      slug: c.object.slug,
      name: c.object.name,
      type: c.object.type,
      subtitle: c.object.subtitle,
      details: c.object.details,
      images: c.all.map((image) => serialize(image, c.selected?.id === image.id)),
    })),
  });
}

/** Leaves out the owner id and storage keys; the URLs are what matter. */
function serialize(image: BinderImage, shownOnGrid: boolean) {
  return {
    id: image.id,
    selected: shownOnGrid,
    url: publicUrl(image.storageKey),
    thumbUrl: image.thumbKey ? publicUrl(image.thumbKey) : null,
    width: image.width,
    height: image.height,
    byteSize: image.byteSize,
    uploadedAt: image.createdAt,
    capturedAt: image.capturedAt,
    location: image.location,
    telescope: image.telescope,
    camera: image.camera,
    mount: image.mount,
    filters: image.filters,
    focalLengthMm: image.focalLengthMm,
    apertureMm: image.apertureMm,
    subExposureSec: image.subExposureSec,
    frameCount: image.frameCount,
    totalIntegrationMin: image.totalIntegrationMin,
    isoOrGain: image.isoOrGain,
    processingSoftware: image.processingSoftware,
    notes: image.notes,
    likeCount: image.likeCount,
    likedByYou: image.likedByViewer,
  };
}
