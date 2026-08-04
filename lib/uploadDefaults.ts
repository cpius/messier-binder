import type { BinderCell } from "./queries";
import { getCatalogue } from "./catalogue";
import type { Image } from "./schema";

/**
 * Fields describing the *setup* rather than the *shot*.
 *
 * These carry over between uploads: the same scope, camera and mount get used
 * for months. Date, frame count, sub length, total integration and notes are
 * deliberately excluded - they change with every target, and prefilling them
 * would quietly attach wrong data to an image.
 */
export const CARRIED_OVER = [
  "telescope",
  "camera",
  "mount",
  "filters",
  "location",
  "isoOrGain",
  "processingSoftware",
  "focalLengthMm",
  "apertureMm",
] as const;

export type CarriedField = (typeof CARRIED_OVER)[number];

/** Text fields worth offering as a pick-list of everything used before. */
const SUGGESTED: CarriedField[] = [
  "telescope",
  "camera",
  "mount",
  "filters",
  "location",
  "isoOrGain",
  "processingSoftware",
];

export interface UploadDefaults {
  /** Values from the most recent upload, ready to prefill. */
  values: Partial<Record<CarriedField, string>>;
  /** Every distinct value used before, most recent first, per field. */
  suggestions: Partial<Record<CarriedField, string[]>>;
  /** The image the prefill came from, for showing where it originated. */
  source: Image | null;
  /** That image's object as a label - "M27", "Saturn" - since the id alone
   *  means nothing once there is more than one catalogue. */
  sourceLabel: string | null;
}

function asText(v: unknown): string | null {
  if (v === null || v === undefined || v === "") return null;
  return String(v);
}

/**
 * Derived on the client from the binder that is already loaded, so reusing a
 * previous setup costs no extra request.
 */
export function getUploadDefaults(cells: BinderCell[]): UploadDefaults {
  const all = cells
    .flatMap((c) => c.all)
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );

  if (all.length === 0) {
    return { values: {}, suggestions: {}, source: null, sourceLabel: null };
  }

  const values: Partial<Record<CarriedField, string>> = {};
  // Not necessarily all from the newest image: if the last upload left the
  // mount blank, fall back to the most recent one that filled it in.
  for (const field of CARRIED_OVER) {
    for (const img of all) {
      const v = asText(img[field]);
      if (v !== null) {
        values[field] = v;
        break;
      }
    }
  }

  const suggestions: Partial<Record<CarriedField, string[]>> = {};
  for (const field of SUGGESTED) {
    const seen = new Set<string>();
    for (const img of all) {
      const v = asText(img[field]);
      if (v !== null) seen.add(v);
    }
    if (seen.size > 0) suggestions[field] = [...seen].slice(0, 15);
  }

  const source = all[0];
  const sourceLabel =
    getCatalogue(source.catalogue).objects.find((o) => o.id === source.objectId)
      ?.slug ?? null;

  return { values, suggestions, source, sourceLabel };
}
