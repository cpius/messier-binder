import type { MessierObject, ObjectType } from "./messier";

/**
 * Approximate ages.
 *
 * "Age" is not one quantity across these object types, so what is measured
 * differs and the label says which:
 *
 *   supernova remnant  - time since the explosion
 *   planetary nebula   - expansion age of the ejected shell
 *   open cluster       - main-sequence turn-off age of its stars
 *   diffuse nebula     - age of the young cluster lighting it up
 *   globular cluster   - age of its stellar population
 *   galaxy             - when its oldest stars formed
 *
 * Values are approximate and published estimates often disagree, sometimes by
 * a factor of two or more. M57 is the standard example: kinematic expansion
 * gives roughly 7,000 years while other methods give around 20,000.
 *
 * Objects that are only a chance alignment - an asterism, an optical double, a
 * star cloud - have no single age, and get null rather than an invented one.
 */

export type AgePrecision = "measured" | "typical";

interface Age {
  years: number;
  precision: AgePrecision;
}

/** Per-object, where the value is specific to that object. */
const SPECIFIC: Record<number, number> = {
  // Supernova remnant: SN 1054 was recorded, so this one is genuinely dated.
  1: 970,

  // Planetary nebulae - expansion ages, all rough.
  27: 10_000,
  57: 20_000,
  76: 15_000,
  97: 8_000,

  // Diffuse nebulae - age of the embedded young cluster.
  8: 2_000_000,
  16: 2_000_000,
  17: 1_000_000,
  20: 300_000,
  42: 2_000_000,
  43: 2_000_000,
  78: 1_000_000,

  // Open clusters - main-sequence turn-off ages. These span a huge range,
  // from a few million years to older than the Sun, so no class default
  // would be meaningful.
  6: 100_000_000,
  7: 200_000_000,
  11: 250_000_000,
  18: 32_000_000,
  21: 5_000_000,
  23: 300_000_000,
  25: 90_000_000,
  26: 89_000_000,
  29: 10_000_000,
  34: 200_000_000,
  35: 110_000_000,
  36: 25_000_000,
  37: 350_000_000,
  38: 220_000_000,
  39: 280_000_000,
  41: 190_000_000,
  44: 600_000_000,
  45: 100_000_000,
  46: 250_000_000,
  47: 78_000_000,
  48: 300_000_000,
  50: 100_000_000,
  52: 35_000_000,
  67: 4_000_000_000, // one of the oldest open clusters known
  93: 100_000_000,
  103: 22_000_000,
};

/**
 * Class-level fallbacks, used only where the members really are alike.
 *
 * Globulars all formed early and cluster tightly around 12 billion years, and
 * galaxies' oldest stars go back to roughly 13. Quoting a distinct figure for
 * each of the 29 globulars would imply a precision this catalogue does not
 * have, so they share one clearly-labelled value.
 */
const BY_TYPE: Partial<Record<ObjectType, number>> = {
  "globular-cluster": 12_000_000_000,
  galaxy: 13_000_000_000,
};

export function getAge(object: MessierObject): Age | null {
  const specific = SPECIFIC[object.id];
  if (specific !== undefined) return { years: specific, precision: "measured" };

  const byType = BY_TYPE[object.type];
  if (byType !== undefined) return { years: byType, precision: "typical" };

  return null;
}

/** "970 years", "20,000 years", "100 million years", "12 billion years" */
export function formatAge(years: number): string {
  if (years >= 1_000_000_000) {
    const bn = years / 1_000_000_000;
    return `${bn % 1 === 0 ? bn : bn.toFixed(1)} billion years`;
  }
  if (years >= 1_000_000) {
    const mn = years / 1_000_000;
    return `${mn % 1 === 0 ? mn : mn.toFixed(1)} million years`;
  }
  return `${years.toLocaleString("en-GB")} years`;
}

/** What the number actually measures, for the given object type. */
export function ageBasis(type: ObjectType): string | null {
  switch (type) {
    case "supernova-remnant":
      return "time since the explosion";
    case "planetary-nebula":
      return "expansion age of the shell";
    case "open-cluster":
      return "main-sequence turn-off age";
    case "nebula":
      return "age of the young cluster within";
    case "globular-cluster":
      return "typical for globular clusters";
    case "galaxy":
      return "when its oldest stars formed";
    default:
      return null;
  }
}
