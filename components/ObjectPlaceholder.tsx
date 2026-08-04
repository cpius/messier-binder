import type { ObjectType } from "@/lib/messier";

/**
 * Type-appropriate placeholder for objects with no image yet.
 *
 * Inline SVG rather than files: 110 cells means 110 requests otherwise, and
 * these need to stay crisp from 96px thumbnails up to the modal's large view.
 *
 * Everything is drawn from a seeded PRNG keyed on the catalogue number, so a
 * cluster's stars land differently for M13 than for M92 while staying stable
 * between server and client render. Math.random() here would desynchronise
 * hydration.
 */

/** mulberry32 - small, fast, and deterministic for a given seed. */
function rng(seed: number) {
  let a = seed * 0x9e3779b9;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface Dot {
  cx: number;
  cy: number;
  r: number;
  o: number;
}

/** Points scattered in a disc; `bias` above 1 concentrates them centrally. */
function disc(
  next: () => number,
  count: number,
  radius: number,
  bias: number,
  maxR: number,
): Dot[] {
  return Array.from({ length: count }, () => {
    const angle = next() * Math.PI * 2;
    const dist = Math.pow(next(), bias) * radius;
    return {
      cx: 50 + Math.cos(angle) * dist,
      cy: 50 + Math.sin(angle) * dist,
      r: 0.5 + next() * maxR,
      o: 0.35 + next() * 0.55,
    };
  });
}

function Dots({ dots }: { dots: Dot[] }) {
  return (
    <>
      {dots.map((d, i) => (
        <circle
          key={i}
          cx={d.cx.toFixed(2)}
          cy={d.cy.toFixed(2)}
          r={d.r.toFixed(2)}
          fill="currentColor"
          opacity={d.o.toFixed(2)}
        />
      ))}
    </>
  );
}

function Shape({ type, seed }: { type: ObjectType; seed: number }) {
  const next = rng(seed);

  switch (type) {
    case "galaxy": {
      // Two logarithmic arms, rotated per object so the grid is not tiled.
      const turn = next() * 360;
      const arm = (dir: number) => {
        const pts: string[] = [];
        for (let t = 0; t <= 1.001; t += 0.05) {
          const a = dir + t * Math.PI * 1.9;
          const r = 4 + t * 30;
          pts.push(`${(50 + Math.cos(a) * r).toFixed(2)},${(50 + Math.sin(a) * r * 0.62).toFixed(2)}`);
        }
        return pts.join(" ");
      };
      return (
        <g transform={`rotate(${turn.toFixed(1)} 50 50)`}>
          <ellipse cx="50" cy="50" rx="34" ry="21" fill="currentColor" opacity="0.07" />
          <polyline points={arm(0)} fill="none" stroke="currentColor" strokeWidth="2.2" opacity="0.5" strokeLinecap="round" />
          <polyline points={arm(Math.PI)} fill="none" stroke="currentColor" strokeWidth="2.2" opacity="0.5" strokeLinecap="round" />
          <ellipse cx="50" cy="50" rx="7" ry="5" fill="currentColor" opacity="0.75" />
        </g>
      );
    }

    case "globular-cluster":
      // Dense and centrally concentrated - the defining look of a globular.
      return (
        <>
          <circle cx="50" cy="50" r="28" fill="currentColor" opacity="0.06" />
          <Dots dots={disc(next, 90, 27, 2.1, 1.0)} />
        </>
      );

    case "open-cluster":
      // Sparse, evenly scattered, a few brighter members.
      return <Dots dots={disc(next, 16, 30, 0.85, 1.6)} />;

    case "nebula": {
      // Overlapping soft lobes read as diffuse emission.
      const lobes = Array.from({ length: 4 }, () => ({
        cx: 50 + (next() - 0.5) * 26,
        cy: 50 + (next() - 0.5) * 20,
        rx: 14 + next() * 13,
        ry: 10 + next() * 11,
      }));
      return (
        <>
          {lobes.map((l, i) => (
            <ellipse
              key={i}
              cx={l.cx.toFixed(2)}
              cy={l.cy.toFixed(2)}
              rx={l.rx.toFixed(2)}
              ry={l.ry.toFixed(2)}
              fill="currentColor"
              opacity="0.16"
            />
          ))}
          <Dots dots={disc(next, 10, 32, 0.8, 0.9)} />
        </>
      );
    }

    case "planetary-nebula":
      // A shell seen as a ring, with the progenitor star at the centre.
      return (
        <>
          <circle cx="50" cy="50" r="24" fill="none" stroke="currentColor" strokeWidth="7" opacity="0.28" />
          <circle cx="50" cy="50" r="24" fill="none" stroke="currentColor" strokeWidth="2" opacity="0.55" />
          <circle cx="50" cy="50" r="2.6" fill="currentColor" opacity="0.9" />
        </>
      );

    case "supernova-remnant": {
      // Ragged expanding shell rather than a clean ring.
      const spokes = 15;
      const pts = Array.from({ length: spokes }, (_, i) => {
        const a = (i / spokes) * Math.PI * 2;
        const r = 20 + next() * 12;
        return `${(50 + Math.cos(a) * r).toFixed(2)},${(50 + Math.sin(a) * r).toFixed(2)}`;
      });
      return (
        <>
          <polygon points={pts.join(" ")} fill="currentColor" opacity="0.1" />
          <polygon points={pts.join(" ")} fill="none" stroke="currentColor" strokeWidth="1.6" opacity="0.5" strokeLinejoin="round" />
          <Dots dots={disc(next, 8, 18, 1.4, 0.8)} />
        </>
      );
    }

    case "star-cloud":
      // A crowded field, denser than an open cluster and unbounded.
      return <Dots dots={disc(next, 150, 36, 0.6, 0.75)} />;

    case "double-star": {
      const sep = 13 + next() * 5;
      return (
        <g transform={`rotate(${(next() * 360).toFixed(1)} 50 50)`}>
          <circle cx={50 - sep} cy="50" r="6" fill="currentColor" opacity="0.85" />
          <circle cx={50 + sep} cy="50" r="4" fill="currentColor" opacity="0.6" />
        </g>
      );
    }

    case "star": {
      // Bright disc with a corona of rays: unmistakable at 40px.
      const rays = 12;
      return (
        <>
          {Array.from({ length: rays }, (_, i) => {
            const a = (i / rays) * Math.PI * 2;
            return (
              <line
                key={i}
                x1={(50 + Math.cos(a) * 26).toFixed(2)}
                y1={(50 + Math.sin(a) * 26).toFixed(2)}
                x2={(50 + Math.cos(a) * 38).toFixed(2)}
                y2={(50 + Math.sin(a) * 38).toFixed(2)}
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
                opacity="0.45"
              />
            );
          })}
          <circle cx="50" cy="50" r="22" fill="currentColor" opacity="0.85" />
        </>
      );
    }

    case "moon": {
      // Gibbous rather than full: a plain disc would read as any planet, and
      // the terminator is what makes it the Moon.
      const craters = Array.from({ length: 6 }, () => ({
        cx: 50 + (next() - 0.5) * 34,
        cy: 50 + (next() - 0.5) * 34,
        r: 2 + next() * 4,
      }));
      return (
        <>
          <defs>
            <mask id={`moon-${seed}`}>
              <rect width="100" height="100" fill="black" />
              <circle cx="50" cy="50" r="30" fill="white" />
              <ellipse cx="30" cy="50" rx="20" ry="30" fill="black" />
            </mask>
          </defs>
          <circle cx="50" cy="50" r="30" fill="currentColor" opacity="0.12" />
          <g mask={`url(#moon-${seed})`}>
            <circle cx="50" cy="50" r="30" fill="currentColor" opacity="0.75" />
            {craters.map((c, i) => (
              <circle
                key={i}
                cx={c.cx.toFixed(2)}
                cy={c.cy.toFixed(2)}
                r={c.r.toFixed(2)}
                fill="var(--background)"
                opacity="0.35"
              />
            ))}
          </g>
        </>
      );
    }

    case "rocky-planet": {
      const marks = Array.from({ length: 4 }, () => ({
        cx: 50 + (next() - 0.5) * 26,
        cy: 50 + (next() - 0.5) * 26,
        r: 2 + next() * 4,
      }));
      return (
        <>
          <circle cx="50" cy="50" r="24" fill="currentColor" opacity="0.7" />
          {marks.map((m, i) => (
            <circle
              key={i}
              cx={m.cx.toFixed(2)}
              cy={m.cy.toFixed(2)}
              r={m.r.toFixed(2)}
              fill="var(--background)"
              opacity="0.25"
            />
          ))}
        </>
      );
    }

    case "gas-giant": {
      // Banding is the giveaway, so it is drawn rather than implied.
      return (
        <>
          <circle cx="50" cy="50" r="30" fill="currentColor" opacity="0.6" />
          <g opacity="0.35">
            {[-18, -8, 2, 12, 22].map((dy, i) => {
              const half = Math.sqrt(Math.max(0, 30 * 30 - dy * dy));
              return (
                <rect
                  key={i}
                  x={50 - half}
                  y={50 + dy}
                  width={half * 2}
                  height={i === 2 ? 5 : 3}
                  fill="var(--background)"
                />
              );
            })}
          </g>
          <ellipse cx="62" cy="56" rx="6" ry="3.2" fill="var(--background)" opacity="0.5" />
        </>
      );
    }

    case "ringed-planet":
      return (
        <g transform="rotate(-18 50 50)">
          <circle cx="50" cy="50" r="21" fill="currentColor" opacity="0.65" />
          <ellipse
            cx="50"
            cy="50"
            rx="38"
            ry="10"
            fill="none"
            stroke="currentColor"
            strokeWidth="3.4"
            opacity="0.55"
          />
          <ellipse
            cx="50"
            cy="50"
            rx="30"
            ry="7.5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            opacity="0.4"
          />
        </g>
      );

    case "ice-giant":
      // Smooth and featureless, which is exactly how they look.
      return (
        <>
          <circle cx="50" cy="50" r="26" fill="currentColor" opacity="0.55" />
          <circle cx="50" cy="50" r="26" fill="none" stroke="currentColor" strokeWidth="1.4" opacity="0.5" />
          <ellipse cx="43" cy="43" rx="9" ry="6" fill="var(--background)" opacity="0.18" />
        </>
      );

    case "asterism": {
      // A handful of stars joined into a figure, the way one is recognised.
      const n = 5;
      const stars = Array.from({ length: n }, (_, i) => {
        const a = (i / n) * Math.PI * 2 + next() * 0.7;
        const r = 14 + next() * 16;
        return { x: 50 + Math.cos(a) * r, y: 50 + Math.sin(a) * r, r: 2 + next() * 2 };
      });
      return (
        <>
          <polyline
            points={stars.map((s) => `${s.x.toFixed(2)},${s.y.toFixed(2)}`).join(" ")}
            fill="none"
            stroke="currentColor"
            strokeWidth="1"
            opacity="0.3"
          />
          {stars.map((s, i) => (
            <circle key={i} cx={s.x.toFixed(2)} cy={s.y.toFixed(2)} r={s.r.toFixed(2)} fill="currentColor" opacity="0.8" />
          ))}
        </>
      );
    }
  }
}

export default function ObjectPlaceholder({
  type,
  seed,
  className = "",
}: {
  type: ObjectType;
  /** Catalogue number - keeps each object's scatter distinct but stable. */
  seed: number;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 100 100"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <Shape type={type} seed={seed} />
    </svg>
  );
}
