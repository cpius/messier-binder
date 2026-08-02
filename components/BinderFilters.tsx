"use client";

import type { ObjectType } from "@/lib/messier";
import { OBJECT_TYPE_LABELS } from "@/lib/messier";
import type { SkyBand } from "@/lib/observing";
import { SKY_BANDS } from "@/lib/observing";

/**
 * Filter chips for object type and sky band.
 *
 * Kept to a single scrolling row rather than a wrapping block. Thirteen chips
 * would wrap to three lines on a phone, and every line taken here comes
 * straight out of the grid, which has to fit the viewport.
 */

function Chip({
  label,
  count,
  active,
  onClick,
}: {
  label: string;
  count: number;
  active: boolean;
  onClick: () => void;
}) {
  const empty = count === 0;
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={empty && !active}
      aria-pressed={active}
      className={`shrink-0 rounded-full border px-2.5 py-1 text-xs whitespace-nowrap transition ${
        active
          ? "border-accent bg-accent/15 text-accent"
          : "border-border text-muted hover:border-border-bright hover:text-foreground"
      } disabled:opacity-30`}
    >
      {label}
      <span className={`ml-1.5 font-mono ${active ? "" : "text-muted-dim"}`}>
        {count}
      </span>
    </button>
  );
}

export default function BinderFilters({
  types,
  bands,
  typeCounts,
  bandCounts,
  visible,
  total,
  onToggleType,
  onToggleBand,
  onClear,
}: {
  types: Set<ObjectType>;
  bands: Set<SkyBand>;
  typeCounts: Record<string, number>;
  bandCounts: Record<string, number>;
  visible: number;
  total: number;
  onToggleType: (t: ObjectType) => void;
  onToggleBand: (b: SkyBand) => void;
  onClear: () => void;
}) {
  const active = types.size > 0 || bands.size > 0;

  // Types with nothing in the catalogue are not worth a chip at all.
  const shownTypes = (
    Object.keys(OBJECT_TYPE_LABELS) as ObjectType[]
  ).filter((t) => (typeCounts[t] ?? 0) > 0);

  return (
    <div className="flex shrink-0 items-center gap-2 overflow-x-auto pb-2">
      {shownTypes.map((t) => (
        <Chip
          key={t}
          label={OBJECT_TYPE_LABELS[t]}
          count={typeCounts[t] ?? 0}
          active={types.has(t)}
          onClick={() => onToggleType(t)}
        />
      ))}

      <span className="h-4 w-px shrink-0 bg-border" aria-hidden="true" />

      {SKY_BANDS.map(({ band, label }) => (
        <Chip
          key={band}
          label={label}
          count={bandCounts[band] ?? 0}
          active={bands.has(band)}
          onClick={() => onToggleBand(band)}
        />
      ))}

      {active && (
        <>
          <span className="h-4 w-px shrink-0 bg-border" aria-hidden="true" />
          <button
            type="button"
            onClick={onClear}
            className="shrink-0 rounded-full px-2.5 py-1 text-xs whitespace-nowrap text-muted-dim transition hover:text-foreground"
          >
            Clear
          </button>
          <span className="shrink-0 font-mono text-xs whitespace-nowrap text-muted">
            {visible} / {total}
          </span>
        </>
      )}
    </div>
  );
}
