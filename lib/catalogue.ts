import {
  MESSIER_OBJECTS,
  OBJECT_TYPE_LABELS,
  formatDistance,
  type ObjectType,
} from "./messier";
import { getObservingInfo, type SkyBand } from "./observing";
import { getAge, formatAge, ageBasis } from "./ages";
import {
  SOLAR_OBJECTS,
  SOLAR_SYSTEM_AGE_YEARS,
  formatDiameter,
} from "./solar";

/**
 * Two catalogues share one binder.
 *
 * Rather than teach the UI about Messier objects and planets separately, each
 * catalogue flattens its own data into this shape and the grid, modal and
 * upload flow stay catalogue-agnostic. The detail rows differ completely -
 * magnitude and constellation mean nothing for Jupiter, and orbital period
 * means nothing for a globular cluster - so they are supplied as data rather
 * than branched on in the view.
 */

export type CatalogueId = "messier" | "solar";

export interface DetailRow {
  label: string;
  value: string;
  /** Smaller line beneath, e.g. what an age actually measures. */
  note?: string;
}

export interface BinderObject {
  catalogue: CatalogueId;
  /** Position within its own catalogue, 1-based. */
  id: number;
  /** "M31", "Saturn" - the label on the grid cell. */
  slug: string;
  name: string | null;
  type: ObjectType;
  /** Line under the title in the modal. */
  subtitle: string;
  details: DetailRow[];
  /** Shown with the placeholder when nothing has been uploaded. */
  emptyNote?: { headline: string; detail?: string };
  /** Only fixed stars sit in a band of sky; planets wander along the ecliptic. */
  band?: SkyBand;
}

export interface Catalogue {
  id: CatalogueId;
  label: string;
  /** Title above the grid. */
  title: string;
  subtitle: string;
  objects: BinderObject[];
}

function messierObjects(): BinderObject[] {
  return MESSIER_OBJECTS.map((o) => {
    const observing = getObservingInfo(o);
    const age = getAge(o);
    const basis = ageBasis(o.type);

    const details: DetailRow[] = [
      { label: "Type", value: OBJECT_TYPE_LABELS[o.type] },
      { label: "Constellation", value: o.constellation },
      { label: "Magnitude", value: o.magnitude.toFixed(1) },
      { label: "Distance", value: formatDistance(o.distanceKly) },
    ];
    if (age) {
      details.push({
        label: "Age",
        value: formatAge(age.years),
        note: basis ?? undefined,
      });
    }
    if (observing) {
      details.push({ label: "Best seen", value: observing.summary });
      details.push({ label: "Sky", value: observing.bandLabel });
    }

    return {
      catalogue: "messier" as const,
      id: o.id,
      slug: o.slug,
      name: o.name,
      type: o.type,
      subtitle: `${OBJECT_TYPE_LABELS[o.type]} in ${o.constellation}`,
      details,
      emptyNote: observing
        ? {
            headline: `Best in ${observing.north} (${observing.northMonths}) from the northern hemisphere, ${observing.south} (${observing.southMonths}) from the southern.`,
            detail: observing.bandNote,
          }
        : undefined,
      band: observing?.band,
    };
  });
}

function solarObjects(): BinderObject[] {
  return SOLAR_OBJECTS.map((o) => ({
    catalogue: "solar" as const,
    id: o.id,
    slug: o.slug,
    name: o.name,
    type: o.type,
    subtitle: o.subtitle,
    details: [
      { label: "Type", value: OBJECT_TYPE_LABELS[o.type] },
      { label: "Distance", value: o.distance },
      { label: "Diameter", value: formatDiameter(o.diameterKm) },
      { label: "Period", value: o.period },
      {
        label: "Age",
        value: formatAge(SOLAR_SYSTEM_AGE_YEARS),
        // One figure for the whole system rather than nine near-identical
        // ones implying a precision that is not there.
        note: "the system formed together",
      },
    ],
    emptyNote: { headline: o.observing },
    // No band: these move against the fixed stars, so a sky band would be a
    // snapshot rather than a property.
  }));
}

const CATALOGUES: Record<CatalogueId, Catalogue> = {
  messier: {
    id: "messier",
    label: "Messier",
    title: "Messier Binder",
    subtitle: "All 110 objects in Charles Messier’s catalogue.",
    objects: messierObjects(),
  },
  solar: {
    id: "solar",
    label: "Solar System",
    title: "Solar System",
    subtitle: "The Sun, the Moon and the eight planets.",
    objects: solarObjects(),
  },
};

export const CATALOGUE_IDS: CatalogueId[] = ["messier", "solar"];

export function getCatalogue(id: CatalogueId): Catalogue {
  return CATALOGUES[id];
}

/** Anything unrecognised falls back to Messier rather than erroring. */
export function parseCatalogue(raw: string | null | undefined): CatalogueId {
  return raw === "solar" ? "solar" : "messier";
}

/** Guards the API: a solar id of 40 is as invalid as a Messier id of 200. */
export function isValidObjectId(catalogue: CatalogueId, id: number): boolean {
  return Number.isInteger(id) && id >= 1 && id <= getCatalogue(catalogue).objects.length;
}
