import { MESSIER_OBJECTS, type MessierObject } from "./messier";

/**
 * When and from where each object can be photographed.
 *
 * Derived from the constellation rather than from per-object coordinates.
 * Right ascension and declination would give a sharper answer, but the
 * catalogue here carries no coordinates and inventing 110 of them would make
 * the result look precise while being unreliable. Constellation is data we
 * actually have, and it is what an observer plans around anyway.
 *
 * Seasons are the months the object is well placed in the evening sky. They
 * are stated from the northern hemisphere and flipped for the south, which is
 * exactly a six-month offset.
 *
 * Worth knowing: Messier compiled the catalogue from Paris at about 49 degrees
 * north, so every one of the 110 is reachable from mid-northern latitudes. The
 * hemisphere note below is about how *comfortable* an object is, not whether
 * it clears the horizon at all.
 */

export type Season = "winter" | "spring" | "summer" | "autumn";

/** How far north or south the constellation sits. */
export type SkyBand = "far-north" | "north" | "equatorial" | "south";

interface Observing {
  season: Season;
  band: SkyBand;
}

const CONSTELLATIONS: Record<string, Observing> = {
  Andromeda: { season: "autumn", band: "north" },
  Aquarius: { season: "autumn", band: "equatorial" },
  Auriga: { season: "winter", band: "north" },
  Cancer: { season: "winter", band: "equatorial" },
  "Canes Venatici": { season: "spring", band: "north" },
  "Canis Major": { season: "winter", band: "equatorial" },
  Capricornus: { season: "autumn", band: "equatorial" },
  Cassiopeia: { season: "autumn", band: "far-north" },
  Cetus: { season: "autumn", band: "equatorial" },
  "Coma Berenices": { season: "spring", band: "equatorial" },
  Cygnus: { season: "summer", band: "north" },
  Draco: { season: "summer", band: "far-north" },
  Gemini: { season: "winter", band: "equatorial" },
  Hercules: { season: "summer", band: "north" },
  Hydra: { season: "spring", band: "equatorial" },
  Lepus: { season: "winter", band: "equatorial" },
  Leo: { season: "spring", band: "equatorial" },
  Lyra: { season: "summer", band: "north" },
  Monoceros: { season: "winter", band: "equatorial" },
  Ophiuchus: { season: "summer", band: "equatorial" },
  Orion: { season: "winter", band: "equatorial" },
  Pegasus: { season: "autumn", band: "equatorial" },
  Perseus: { season: "autumn", band: "north" },
  Pisces: { season: "autumn", band: "equatorial" },
  Puppis: { season: "winter", band: "equatorial" },
  Sagitta: { season: "summer", band: "equatorial" },
  Sagittarius: { season: "summer", band: "south" },
  Scorpius: { season: "summer", band: "south" },
  Scutum: { season: "summer", band: "equatorial" },
  Serpens: { season: "summer", band: "equatorial" },
  Taurus: { season: "winter", band: "equatorial" },
  Triangulum: { season: "autumn", band: "north" },
  "Ursa Major": { season: "spring", band: "far-north" },
  Virgo: { season: "spring", band: "equatorial" },
  Vulpecula: { season: "summer", band: "equatorial" },
};

/** Six months apart, by definition. */
const OPPOSITE: Record<Season, Season> = {
  winter: "summer",
  summer: "winter",
  spring: "autumn",
  autumn: "spring",
};

const MONTHS: Record<Season, string> = {
  winter: "Dec–Feb",
  spring: "Mar–May",
  summer: "Jun–Aug",
  autumn: "Sep–Nov",
};

const BAND_LABEL: Record<SkyBand, string> = {
  "far-north": "Far northern sky",
  north: "Northern sky",
  equatorial: "Celestial equator",
  south: "Southern sky",
};

/** North to south, for filter controls. Short labels: chips are tight. */
export const SKY_BANDS: ReadonlyArray<{ band: SkyBand; label: string }> = [
  { band: "far-north", label: "Far north" },
  { band: "north", label: "North" },
  { band: "equatorial", label: "Equator" },
  { band: "south", label: "South" },
];

/** The band alone, without building the full observing summary. */
export function getSkyBand(object: MessierObject): SkyBand | null {
  return CONSTELLATIONS[object.constellation]?.band ?? null;
}

const BAND_NOTE: Record<SkyBand, string> = {
  "far-north":
    "Circumpolar or nearly so from mid-northern latitudes, and never rises from much of the southern hemisphere.",
  north:
    "Comfortable from the northern hemisphere; stays low from southern mid-latitudes.",
  equatorial: "Reachable from both hemispheres.",
  south:
    "Low from mid-northern latitudes, where it is best caught near culmination; far better from the south.",
};

const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

export interface ObservingInfo {
  /** Best evening season in the northern hemisphere. */
  north: Season;
  /** Best evening season in the southern hemisphere. */
  south: Season;
  /** Approximate months, northern hemisphere. */
  northMonths: string;
  /** Approximate months, southern hemisphere. */
  southMonths: string;
  band: SkyBand;
  bandLabel: string;
  bandNote: string;
  /** "Autumn up north, spring down south" */
  summary: string;
}

export function getObservingInfo(object: MessierObject): ObservingInfo | null {
  const entry = CONSTELLATIONS[object.constellation];
  if (!entry) return null;

  const south = OPPOSITE[entry.season];
  return {
    north: entry.season,
    south,
    northMonths: MONTHS[entry.season],
    southMonths: MONTHS[south],
    band: entry.band,
    bandLabel: BAND_LABEL[entry.band],
    bandNote: BAND_NOTE[entry.band],
    summary: `${cap(entry.season)} in the north, ${south} in the south`,
  };
}

/**
 * Every constellation in the catalogue must have an entry, otherwise objects
 * silently lose their observing note. Checked at import in development rather
 * than left to be noticed in the UI.
 */
if (process.env.NODE_ENV !== "production") {
  const missing = [
    ...new Set(
      MESSIER_OBJECTS.map((o) => o.constellation).filter(
        (c) => !CONSTELLATIONS[c],
      ),
    ),
  ];
  if (missing.length > 0) {
    console.error(
      `[observing] no entry for constellation(s): ${missing.join(", ")}`,
    );
  }
}
