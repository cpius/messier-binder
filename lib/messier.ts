/**
 * The Messier catalogue: M1-M110.
 *
 * Note there is no M111. Messier's own published catalogue ended at M103;
 * M104-M110 were appended later by other astronomers working from his notes.
 *
 * Distances are in thousands of light years (kly) so one unit works for both
 * globular clusters and galaxies. Magnitudes and distances vary between
 * sources - these are typical published values and are meant for display,
 * not for anything that needs precision.
 */

export type ObjectType =
  // Deep sky, from the Messier catalogue.
  | "galaxy"
  | "globular-cluster"
  | "open-cluster"
  | "nebula"
  | "planetary-nebula"
  | "supernova-remnant"
  | "star-cloud"
  | "double-star"
  | "asterism"
  // Solar System.
  | "star"
  | "moon"
  | "rocky-planet"
  | "gas-giant"
  | "ringed-planet"
  | "ice-giant";

export interface MessierObject {
  /** Catalogue number, 1-110 */
  id: number;
  /** "M1", used in URLs and as the display label */
  slug: string;
  /** Common name, where the object has one */
  name: string | null;
  type: ObjectType;
  constellation: string;
  /** Apparent visual magnitude - lower is brighter */
  magnitude: number;
  /** Distance in thousands of light years */
  distanceKly: number;
}

export const OBJECT_TYPE_LABELS: Record<ObjectType, string> = {
  galaxy: "Galaxy",
  "globular-cluster": "Globular cluster",
  "open-cluster": "Open cluster",
  nebula: "Nebula",
  "planetary-nebula": "Planetary nebula",
  "supernova-remnant": "Supernova remnant",
  "star-cloud": "Star cloud",
  "double-star": "Double star",
  asterism: "Asterism",
  star: "Star",
  moon: "Moon",
  "rocky-planet": "Rocky planet",
  "gas-giant": "Gas giant",
  "ringed-planet": "Ringed planet",
  "ice-giant": "Ice giant",
};

const raw: Array<
  [number, string | null, ObjectType, string, number, number]
> = [
  [1, "Crab Nebula", "supernova-remnant", "Taurus", 8.4, 6.5],
  [2, null, "globular-cluster", "Aquarius", 6.3, 37.5],
  [3, null, "globular-cluster", "Canes Venatici", 6.2, 33.9],
  [4, null, "globular-cluster", "Scorpius", 5.9, 7.2],
  [5, null, "globular-cluster", "Serpens", 5.6, 24.5],
  [6, "Butterfly Cluster", "open-cluster", "Scorpius", 4.2, 1.6],
  [7, "Ptolemy Cluster", "open-cluster", "Scorpius", 3.3, 0.98],
  [8, "Lagoon Nebula", "nebula", "Sagittarius", 6.0, 4.1],
  [9, null, "globular-cluster", "Ophiuchus", 7.7, 25.8],
  [10, null, "globular-cluster", "Ophiuchus", 6.6, 14.3],
  [11, "Wild Duck Cluster", "open-cluster", "Scutum", 6.3, 6.2],
  [12, null, "globular-cluster", "Ophiuchus", 6.7, 15.7],
  [13, "Hercules Globular Cluster", "globular-cluster", "Hercules", 5.8, 22.2],
  [14, null, "globular-cluster", "Ophiuchus", 7.6, 30.3],
  [15, null, "globular-cluster", "Pegasus", 6.2, 33.6],
  [16, "Eagle Nebula", "nebula", "Serpens", 6.0, 7.0],
  [17, "Omega Nebula", "nebula", "Sagittarius", 6.0, 5.0],
  [18, null, "open-cluster", "Sagittarius", 7.5, 4.9],
  [19, null, "globular-cluster", "Ophiuchus", 6.8, 28.7],
  [20, "Trifid Nebula", "nebula", "Sagittarius", 6.3, 5.2],
  [21, null, "open-cluster", "Sagittarius", 6.5, 4.25],
  [22, "Sagittarius Cluster", "globular-cluster", "Sagittarius", 5.1, 10.4],
  [23, null, "open-cluster", "Sagittarius", 6.9, 2.15],
  [24, "Sagittarius Star Cloud", "star-cloud", "Sagittarius", 4.6, 10.0],
  [25, null, "open-cluster", "Sagittarius", 6.5, 2.0],
  [26, null, "open-cluster", "Scutum", 8.0, 5.0],
  [27, "Dumbbell Nebula", "planetary-nebula", "Vulpecula", 7.5, 1.25],
  [28, null, "globular-cluster", "Sagittarius", 6.8, 17.9],
  [29, null, "open-cluster", "Cygnus", 7.1, 4.0],
  [30, null, "globular-cluster", "Capricornus", 7.2, 27.1],
  [31, "Andromeda Galaxy", "galaxy", "Andromeda", 3.4, 2537],
  [32, null, "galaxy", "Andromeda", 8.1, 2900],
  [33, "Triangulum Galaxy", "galaxy", "Triangulum", 5.7, 2900],
  [34, null, "open-cluster", "Perseus", 5.5, 1.5],
  [35, null, "open-cluster", "Gemini", 5.3, 2.8],
  [36, null, "open-cluster", "Auriga", 6.3, 4.1],
  [37, null, "open-cluster", "Auriga", 6.2, 4.5],
  [38, null, "open-cluster", "Auriga", 7.4, 4.2],
  [39, null, "open-cluster", "Cygnus", 5.5, 0.8],
  [40, "Winnecke 4", "double-star", "Ursa Major", 8.4, 0.51],
  [41, null, "open-cluster", "Canis Major", 4.5, 2.3],
  [42, "Orion Nebula", "nebula", "Orion", 4.0, 1.34],
  [43, "De Mairan's Nebula", "nebula", "Orion", 9.0, 1.6],
  [44, "Beehive Cluster", "open-cluster", "Cancer", 3.7, 0.577],
  [45, "Pleiades", "open-cluster", "Taurus", 1.6, 0.44],
  [46, null, "open-cluster", "Puppis", 6.1, 5.4],
  [47, null, "open-cluster", "Puppis", 4.2, 1.6],
  [48, null, "open-cluster", "Hydra", 5.5, 1.5],
  [49, null, "galaxy", "Virgo", 8.4, 55900],
  [50, null, "open-cluster", "Monoceros", 5.9, 3.2],
  [51, "Whirlpool Galaxy", "galaxy", "Canes Venatici", 8.4, 23000],
  [52, null, "open-cluster", "Cassiopeia", 5.0, 5.0],
  [53, null, "globular-cluster", "Coma Berenices", 7.6, 58.0],
  [54, null, "globular-cluster", "Sagittarius", 7.6, 87.4],
  [55, null, "globular-cluster", "Sagittarius", 6.3, 17.6],
  [56, null, "globular-cluster", "Lyra", 8.3, 32.9],
  [57, "Ring Nebula", "planetary-nebula", "Lyra", 8.8, 2.3],
  [58, null, "galaxy", "Virgo", 9.7, 62000],
  [59, null, "galaxy", "Virgo", 9.6, 60000],
  [60, null, "galaxy", "Virgo", 8.8, 55000],
  [61, null, "galaxy", "Virgo", 9.7, 52500],
  [62, null, "globular-cluster", "Ophiuchus", 6.5, 22.5],
  [63, "Sunflower Galaxy", "galaxy", "Canes Venatici", 8.6, 37000],
  [64, "Black Eye Galaxy", "galaxy", "Coma Berenices", 8.5, 24000],
  [65, null, "galaxy", "Leo", 9.3, 35000],
  [66, null, "galaxy", "Leo", 8.9, 36000],
  [67, null, "open-cluster", "Cancer", 6.1, 2.7],
  [68, null, "globular-cluster", "Hydra", 7.8, 33.6],
  [69, null, "globular-cluster", "Sagittarius", 7.6, 29.7],
  [70, null, "globular-cluster", "Sagittarius", 7.9, 29.4],
  [71, null, "globular-cluster", "Sagitta", 8.2, 13.0],
  [72, null, "globular-cluster", "Aquarius", 9.3, 55.4],
  [73, null, "asterism", "Aquarius", 8.9, 2.5],
  [74, "Phantom Galaxy", "galaxy", "Pisces", 9.4, 32000],
  [75, null, "globular-cluster", "Sagittarius", 8.5, 67.5],
  [76, "Little Dumbbell Nebula", "planetary-nebula", "Perseus", 10.1, 2.5],
  [77, "Cetus A", "galaxy", "Cetus", 8.9, 47000],
  [78, null, "nebula", "Orion", 8.3, 1.6],
  [79, null, "globular-cluster", "Lepus", 7.7, 42.1],
  [80, null, "globular-cluster", "Scorpius", 7.9, 32.6],
  [81, "Bode's Galaxy", "galaxy", "Ursa Major", 6.9, 11800],
  [82, "Cigar Galaxy", "galaxy", "Ursa Major", 8.4, 11500],
  [83, "Southern Pinwheel Galaxy", "galaxy", "Hydra", 7.5, 14700],
  [84, null, "galaxy", "Virgo", 9.1, 60000],
  [85, null, "galaxy", "Coma Berenices", 9.1, 60000],
  [86, null, "galaxy", "Virgo", 8.9, 52000],
  [87, "Virgo A", "galaxy", "Virgo", 8.6, 53500],
  [88, null, "galaxy", "Coma Berenices", 9.6, 47000],
  [89, null, "galaxy", "Virgo", 9.8, 50000],
  [90, null, "galaxy", "Virgo", 9.5, 58700],
  [91, null, "galaxy", "Coma Berenices", 10.2, 63000],
  [92, null, "globular-cluster", "Hercules", 6.3, 26.7],
  [93, null, "open-cluster", "Puppis", 6.2, 3.6],
  [94, "Cat's Eye Galaxy", "galaxy", "Canes Venatici", 8.2, 16000],
  [95, null, "galaxy", "Leo", 9.7, 38000],
  [96, null, "galaxy", "Leo", 9.2, 31000],
  [97, "Owl Nebula", "planetary-nebula", "Ursa Major", 9.9, 2.03],
  [98, null, "galaxy", "Coma Berenices", 10.1, 60000],
  [99, "Coma Pinwheel Galaxy", "galaxy", "Coma Berenices", 9.9, 50000],
  [100, null, "galaxy", "Coma Berenices", 9.3, 55000],
  [101, "Pinwheel Galaxy", "galaxy", "Ursa Major", 7.9, 20900],
  [102, "Spindle Galaxy", "galaxy", "Draco", 9.9, 50000],
  [103, null, "open-cluster", "Cassiopeia", 7.4, 8.5],
  [104, "Sombrero Galaxy", "galaxy", "Virgo", 8.0, 29300],
  [105, null, "galaxy", "Leo", 9.3, 32000],
  [106, null, "galaxy", "Canes Venatici", 8.4, 22800],
  [107, null, "globular-cluster", "Ophiuchus", 7.9, 20.9],
  [108, null, "galaxy", "Ursa Major", 10.0, 45000],
  [109, null, "galaxy", "Ursa Major", 9.8, 83500],
  [110, null, "galaxy", "Andromeda", 8.5, 2690],
];

export const MESSIER_OBJECTS: MessierObject[] = raw.map(
  ([id, name, type, constellation, magnitude, distanceKly]) => ({
    id,
    slug: `M${id}`,
    name,
    type,
    constellation,
    magnitude,
    distanceKly,
  }),
);

export const MESSIER_BY_ID = new Map(MESSIER_OBJECTS.map((o) => [o.id, o]));

export function getMessierObject(id: number): MessierObject | undefined {
  return MESSIER_BY_ID.get(id);
}

/** "2.54 Mly" for far things, "6.5 kly" for near ones. */
export function formatDistance(distanceKly: number): string {
  if (distanceKly >= 1000) {
    return `${(distanceKly / 1000).toFixed(2)} Mly`;
  }
  return `${distanceKly} kly`;
}
