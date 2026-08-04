"use client";

import { useState } from "react";
import type { ObjectType } from "@/lib/messier";
import { OBJECT_TYPE_LABELS } from "@/lib/messier";
import type { SkyBand } from "@/lib/observing";
import { SKY_BANDS } from "@/lib/observing";

/**
 * Filter chips for object type and sky band, folded away by default.
 *
 * The toggle and the chips share one row rather than the chips dropping into
 * a panel beneath. Every pixel here comes out of the grid, which has to fit
 * the viewport, so unfolding costs no height at all - the row just scrolls
 * sideways. Collapsed, the whole control is one small button.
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
      className={`shrink-0 rounded-full border px-2.5 py-0.5 text-xs whitespace-nowrap transition ${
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
  const [open, setOpen] = useState(false);
  const activeCount = types.size + bands.size;
  const active = activeCount > 0;

  const shownTypes = (
    Object.keys(OBJECT_TYPE_LABELS) as ObjectType[]
  ).filter((t) => (typeCounts[t] ?? 0) > 0);

  // Planets wander along the ecliptic rather than sitting in a band of sky,
  // so the Solar System catalogue has no bands and the group is dropped
  // rather than shown as four dead chips.
  const hasBands = SKY_BANDS.some(({ band }) => (bandCounts[band] ?? 0) > 0);

  return (
    <div className="flex shrink-0 items-center gap-2 overflow-x-auto px-3 py-1 sm:px-5">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className={`shrink-0 rounded-full border px-2.5 py-0.5 text-xs whitespace-nowrap transition ${
          active
            ? "border-accent/60 text-accent"
            : "border-border text-muted hover:border-border-bright hover:text-foreground"
        }`}
      >
        <span
          aria-hidden="true"
          className={`mr-1 inline-block transition-transform ${open ? "rotate-90" : ""}`}
        >
          ›
        </span>
        Filters
        {active && <span className="ml-1.5 font-mono">{activeCount}</span>}
      </button>

      {/* Folded away but the active selection still needs to be visible,
          otherwise the grid looks wrong for no apparent reason. */}
      {!open && active && (
        <span className="shrink-0 font-mono text-xs whitespace-nowrap text-muted">
          {visible} / {total}
        </span>
      )}

      {open && (
        <>
          {shownTypes.map((t) => (
            <Chip
              key={t}
              label={OBJECT_TYPE_LABELS[t]}
              count={typeCounts[t] ?? 0}
              active={types.has(t)}
              onClick={() => onToggleType(t)}
            />
          ))}

          {hasBands && (
            <>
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
            </>
          )}

          {active && (
            <>
              <span className="h-4 w-px shrink-0 bg-border" aria-hidden="true" />
              <button
                type="button"
                onClick={onClear}
                className="shrink-0 rounded-full px-2.5 py-0.5 text-xs whitespace-nowrap text-muted-dim transition hover:text-foreground"
              >
                Clear
              </button>
              <span className="shrink-0 font-mono text-xs whitespace-nowrap text-muted">
                {visible} / {total}
              </span>
            </>
          )}
        </>
      )}
    </div>
  );
}
