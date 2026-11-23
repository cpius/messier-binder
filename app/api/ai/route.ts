import { getCatalogue } from "@/lib/catalogue";
import {
  ACCEPTED_TYPES,
  MAX_IMAGES_PER_OBJECT,
  MAX_STORAGE_PER_USER,
  MAX_UPLOAD_BYTES,
  MAX_UPLOADS_PER_DAY,
  formatBytes,
} from "@/lib/limits";

/**
 * The manual an AI reads before using the API, in Markdown.
 *
 * Public, so an agent can read it before it has a key. The base URL comes
 * from the request, so the examples are right on localhost, previews and
 * production alike. Limits and object ids are read from the code that
 * enforces them, so the manual cannot drift from it.
 */
export function GET(req: Request) {
  const base = new URL(req.url).origin;
  return new Response(manual(base), {
    headers: { "content-type": "text/markdown; charset=utf-8" },
  });
}

function manual(base: string): string {
  const fence = "```";
  const solar = getCatalogue("solar")
    .objects.map((o) => `${o.id} ${o.slug}`)
    .join(", ");

  return `# Messier Binder API for AI agents

Messier Binder (${base}) collects astrophotographs, one slot per object in two
catalogues: the Messier catalogue (M1 to M110) and the Solar System. Each
person has their own binder. With their AI key you act on their binder as them.

## Authentication

Send the owner's AI key on every request:

    Authorization: Bearer mb_...

The owner finds the key on their profile page, ${base}/profile.
A 401 means the key is wrong, has been rotated, or AI access has been switched
off. Ask the owner for the current key; there is no other way to sign in.

Requests and responses are JSON. Errors come back as {"error": "..."}.

## Read a binder

    GET ${base}/api/binder

Query parameters, all optional:

- catalogue: "messier" (default) or "solar"
- object: one object id, to get just that object
- username: someone else's public binder (needs no key)

Returns owner, completed (objects with at least one image), total, and
objects[]. Each object has id, slug ("M31", "Saturn"), name, type, subtitle,
details, and images[]. Each image has id, selected (the one shown in the
binder), url, thumbUrl, the capture details below, likeCount and likedByYou.

Object ids: Messier 1 to 110 are M1 to M110. Solar System: ${solar}.

## Add an image

Three steps. The file goes straight to storage, never through the API.

1. Ask for an upload URL:

${fence}
POST ${base}/api/upload/presign
{"catalogue": "messier", "objectId": 31, "contentType": "image/jpeg", "byteSize": 4812733}
${fence}

   byteSize must be the file's exact size in bytes. The reply is
   {"imageId", "key", "uploadUrl"}.

2. PUT the raw file to uploadUrl, with no Authorization header. Content-Type
   and Content-Length must match step 1 exactly, since both are signed. The
   URL expires after 10 minutes.

${fence}
curl -X PUT -H "Content-Type: image/jpeg" --upload-file m31.jpg "<uploadUrl>"
${fence}

3. Record it, passing imageId and key back from step 1:

${fence}
POST ${base}/api/images
{"imageId": "...", "catalogue": "messier", "objectId": 31, "storageKey": "<key>",
 "capturedAt": "2026-10-14", "telescope": "RedCat 51", "camera": "ASI2600MC",
 "totalIntegrationMin": 180}
${fence}

   Replies 201 with {"image": {...}}. The first image of an object is shown in
   the binder automatically; send "makeSelected": true to put a later one in
   its place.

Capture details, all optional:

- Text, up to 500 characters: location, telescope, camera, mount, filters,
  isoOrGain, processingSoftware, notes
- capturedAt: "YYYY-MM-DD"
- Numbers: focalLengthMm, apertureMm, subExposureSec (seconds per frame),
  frameCount, totalIntegrationMin (minutes in total)

## Change images

- PATCH ${base}/api/images/<id> makes that image the one shown for its object.
- DELETE ${base}/api/images/<id> deletes the image for good. Confirm with the
  owner before deleting anything.

## Likes

POST or DELETE ${base}/api/likes with {"imageId": "..."} likes or unlikes an
image in anyone's binder.

## Limits

- Types: ${ACCEPTED_TYPES.join(", ")}
- Up to ${formatBytes(MAX_UPLOAD_BYTES)} per file and ${formatBytes(MAX_STORAGE_PER_USER)} per account
- Up to ${MAX_IMAGES_PER_OBJECT} images per object
- Up to ${MAX_UPLOADS_PER_DAY} uploads in any 24 hours
`;
}
