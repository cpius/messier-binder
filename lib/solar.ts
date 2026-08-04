import type { ObjectType } from "./messier";

/**
 * The Solar System binder: the Sun, the Moon and the eight planets.
 *
 * Earth is deliberately absent. It is a planet, but you cannot photograph it
 * from a back garden, and a cell nobody can ever fill would be a permanent
 * gap in everyone's binder.
 *
 * Ordered Sun, Moon, then outward from the Sun, which is how an observer
 * thinks about them rather than by size or discovery.
 *
 * Distances are mean values and vary a great deal over an orbit; the Moon's is
 * from Earth rather than from the Sun, which is why it carries its own label.
 */

export interface SolarObject {
  id: number;
  slug: string;
  /** Only where there is a name beyond the slug; Mars has one, Venus does not. */
  name: string | null;
  type: ObjectType;
  /** One-line description under the title. */
  subtitle: string;
  /** Mean distance, already formatted with its unit and reference point. */
  distance: string;
  /** Equatorial diameter in km. */
  diameterKm: number;
  /** Time to go once around the Sun, or around Earth for the Moon. */
  period: string;
  /** Practical note on when it is worth pointing a camera at. */
  observing: string;
}

export const SOLAR_OBJECTS: SolarObject[] = [
  {
    id: 1,
    slug: "Sun",
    name: "The Sun",
    type: "star",
    subtitle: "The star at the centre of the system",
    distance: "1.00 AU from Earth",
    diameterKm: 1_392_700,
    period: "Rotates in about 25 days at its equator",
    observing:
      "Never without a proper solar filter over the front of the optics - eyepiece filters can crack. Best in steady midday air.",
  },
  {
    id: 2,
    slug: "Moon",
    name: "The Moon",
    type: "moon",
    subtitle: "Earth's only natural satellite",
    distance: "384,400 km from Earth",
    diameterKm: 3_475,
    period: "27.3 days around Earth",
    observing:
      "Most striking a few days either side of first or last quarter, when shadows along the terminator throw the craters into relief. Full moon is flat and glaring.",
  },
  {
    id: 3,
    slug: "Mercury",
    name: null,
    type: "rocky-planet",
    subtitle: "The smallest planet, closest to the Sun",
    distance: "0.39 AU from the Sun",
    diameterKm: 4_879,
    period: "88 days",
    observing:
      "Never far from the Sun, so it is a twilight object low on the horizon at greatest elongation. The hardest of the planets to catch.",
  },
  {
    id: 4,
    slug: "Venus",
    name: null,
    type: "rocky-planet",
    subtitle: "The brightest planet in the sky",
    distance: "0.72 AU from the Sun",
    diameterKm: 12_104,
    period: "225 days",
    observing:
      "Shows phases like the Moon. Brilliant enough to find in daylight, and often better then than against a dark sky, where it simply glares.",
  },
  {
    id: 5,
    slug: "Mars",
    name: "The Red Planet",
    type: "rocky-planet",
    subtitle: "Fourth from the Sun",
    distance: "1.52 AU from the Sun",
    diameterKm: 6_779,
    period: "687 days",
    observing:
      "Worth photographing only near opposition, roughly every 26 months. Between those windows its disc is too small to show detail.",
  },
  {
    id: 6,
    slug: "Jupiter",
    name: "The Giant Planet",
    type: "gas-giant",
    subtitle: "The largest planet",
    distance: "5.20 AU from the Sun",
    diameterKm: 139_820,
    period: "11.9 years",
    observing:
      "The four Galilean moons shift visibly over a single evening. Cloud belts and the Great Red Spot reward short exposures stacked from video.",
  },
  {
    id: 7,
    slug: "Saturn",
    name: "The Ringed Planet",
    type: "ringed-planet",
    subtitle: "Sixth from the Sun",
    distance: "9.58 AU from the Sun",
    diameterKm: 116_460,
    period: "29.5 years",
    observing:
      "The rings open and close over a 15-year cycle and pass edge-on twice in that time, when they nearly vanish.",
  },
  {
    id: 8,
    slug: "Uranus",
    name: null,
    type: "ice-giant",
    subtitle: "Seventh from the Sun",
    distance: "19.2 AU from the Sun",
    diameterKm: 50_724,
    period: "84 years",
    observing:
      "Just at naked-eye limit under a dark sky, and a small featureless green disc through a telescope. Tilted so far it effectively orbits on its side.",
  },
  {
    id: 9,
    slug: "Neptune",
    name: null,
    type: "ice-giant",
    subtitle: "The outermost planet",
    distance: "30.1 AU from the Sun",
    diameterKm: 49_244,
    period: "165 years",
    observing:
      "Never visible without optics, and never more than a tiny blue point. Getting it at all is the achievement.",
  },
];

/** Everything here formed together, so one age covers the whole catalogue. */
export const SOLAR_SYSTEM_AGE_YEARS = 4_600_000_000;

export function formatDiameter(km: number): string {
  return `${km.toLocaleString("en-GB")} km`;
}
