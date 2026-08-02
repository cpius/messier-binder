/**
 * Upload limits.
 *
 * Until sign-up was opened to anyone with a Google account, the only cap was
 * the accepted content type: a signed PUT would take a file of any size, and
 * nothing bounded how many a single account could store. These are the bounds.
 */

/** Largest single file. Comfortable for JPEG exports and modest TIFFs. */
export const MAX_UPLOAD_BYTES = 32 * 1024 * 1024;

/**
 * Decoded pixel ceiling, enforced during thumbnailing.
 *
 * File size alone is not protection: a few hundred KB of PNG can decode to
 * gigapixels and exhaust the function's memory. sharp's own default is around
 * 0.27 gigapixels, which is far more than any real astrophotograph needs.
 */
export const MAX_PIXELS = 80_000_000;

/**
 * Total stored bytes per account.
 *
 * Counts originals only, since that is what `byte_size` records. Thumbnails
 * add roughly 2% on top and are not billed against the quota.
 *
 * Sized against R2's 10 GB free tier: at 500 MB each, twenty accounts fill it.
 * At a typical 5 MB per image that is still around 100 images per person,
 * comfortably more than the 110 objects in the catalogue.
 */
export const MAX_STORAGE_PER_USER = 500 * 1024 * 1024;

/** Stops one object being used as unlimited storage. */
export const MAX_IMAGES_PER_OBJECT = 20;

/** Rolling 24-hour ceiling, so a runaway script is bounded in time. */
export const MAX_UPLOADS_PER_DAY = 50;

export const ACCEPTED_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/tiff",
] as const;

export function formatBytes(n: number): string {
  if (n >= 1024 * 1024 * 1024) return `${(n / 1024 / 1024 / 1024).toFixed(1)} GB`;
  if (n >= 1024 * 1024) return `${Math.round(n / 1024 / 1024)} MB`;
  return `${Math.round(n / 1024)} KB`;
}
