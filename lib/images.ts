/**
 * Client-safe image helpers.
 *
 * Kept separate from lib/storage.ts on purpose: that module imports the AWS
 * SDK at the top level, so anything a client component pulls from it would
 * drag the whole SDK into the browser bundle.
 */

/** Public hostname bound to the bucket as an R2 custom domain. */
export const PUBLIC_IMAGE_HOST =
  process.env.NEXT_PUBLIC_IMAGE_HOST ?? "img.messierbinder.com";

/** Storage keys live in the database; URLs are derived at render time, so the
 *  public hostname can change without a data migration. */
export function publicUrl(key: string): string {
  return `https://${PUBLIC_IMAGE_HOST}/${key}`;
}

/**
 * Keys include the catalogue, so solar object 5 and Messier 5 cannot land on
 * the same path. Images uploaded before the Solar System existed keep their
 * old "m27" style keys; the key is stored per row, so nothing needs moving.
 */
export function originalKey(
  userId: string,
  catalogue: string,
  objectId: number,
  id: string,
) {
  return `u/${userId}/${catalogue}/${objectId}/${id}.jpg`;
}

export function thumbKey(
  userId: string,
  catalogue: string,
  objectId: number,
  id: string,
) {
  return `u/${userId}/${catalogue}/${objectId}/${id}_thumb.webp`;
}
