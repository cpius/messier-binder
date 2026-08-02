"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { BinderCell } from "@/lib/queries";
import { publicUrl } from "@/lib/images";
import ObjectModal from "./ObjectModal";
import ObjectPlaceholder from "./ObjectPlaceholder";
import { getUploadDefaults } from "@/lib/uploadDefaults";

/**
 * Below this the catalogue number is unreadable and just adds noise, so it is
 * dropped. The button keeps its aria-label either way.
 */
const LABEL_MIN_PX = 46;

interface Layout {
  cols: number;
  size: number;
}

/**
 * Pick the column count that makes the cells as large as possible while the
 * whole grid still fits the box.
 *
 * Every count from 1 to n is tried rather than only the divisors of 110: an
 * exact rectangle is tidier but often much smaller. On a 16:9 desktop, the
 * best exact factor is 11x10, while 15x8 - with a part-filled last row -
 * yields noticeably bigger cells.
 */
function bestLayout(width: number, height: number, n: number): Layout {
  let best: Layout = { cols: 1, size: 0 };
  for (let cols = 1; cols <= n; cols++) {
    const rows = Math.ceil(n / cols);
    const size = Math.min(width / cols, height / rows);
    if (size > best.size) best = { cols, size };
  }
  return best;
}

export default function BinderGrid({
  cells,
  canEdit = false,
}: {
  cells: BinderCell[];
  /** False when viewing someone else's binder - hides all mutating actions. */
  canEdit?: boolean;
}) {
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  // Rendered at zero until measured, so nothing flashes at the wrong size.
  const [layout, setLayout] = useState<Layout>({ cols: 11, size: 0 });

  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;

    const measure = () => {
      const { width, height } = el.getBoundingClientRect();
      if (width < 1 || height < 1) return;
      const next = bestLayout(width, height, cells.length);
      setLayout((prev) =>
        prev.cols === next.cols && Math.abs(prev.size - next.size) < 0.5
          ? prev
          : next,
      );
    };
    // Called directly rather than deferred through requestAnimationFrame:
    // rAF is paused in background tabs, which would leave the layout stale
    // exactly when a resize happens off-screen. bestLayout is a 110-step
    // loop, so running it per event costs nothing worth optimising.
    const schedule = measure;

    measure();

    // Window events are the primary signal, not ResizeObserver. RO does not
    // fire in every environment (it delivered nothing at all under browser
    // automation here), and relying on it alone leaves the grid stale and
    // silently clipping objects.
    window.addEventListener("resize", schedule);
    window.addEventListener("orientationchange", schedule);
    // Mobile browsers resize the visual viewport when their chrome collapses
    // without always firing a window resize.
    window.visualViewport?.addEventListener("resize", schedule);

    // Kept as a supplement: it catches layout shifts that change the box
    // without changing the window, such as the sign-in banner disappearing.
    const ro =
      typeof ResizeObserver !== "undefined" ? new ResizeObserver(schedule) : null;
    ro?.observe(el);

    return () => {
      window.removeEventListener("resize", schedule);
      window.removeEventListener("orientationchange", schedule);
      window.visualViewport?.removeEventListener("resize", schedule);
      ro?.disconnect();
    };
  }, [cells.length]);

  // Derived from the binder already in memory, so reusing a previous setup
  // costs no extra request. useMemo because it walks every image.
  const uploadDefaults = useMemo(() => getUploadDefaults(cells), [cells]);

  const open = openIndex !== null ? cells[openIndex] : null;
  const { cols, size } = layout;
  const showLabels = size >= LABEL_MIN_PX;

  return (
    <>
      <div ref={boxRef} className="min-h-0 w-full flex-1 overflow-hidden">
        <div
          className="grid h-full content-center justify-center"
          style={{
            gridTemplateColumns: `repeat(${cols}, ${size}px)`,
            visibility: size > 0 ? "visible" : "hidden",
          }}
        >
          {cells.map((cell, i) => {
            const img = cell.selected;
            return (
              <button
                key={cell.object.id}
                onClick={() => setOpenIndex(i)}
                style={{ width: size, height: size }}
                aria-label={`${cell.object.slug}${
                  cell.object.name ? ` — ${cell.object.name}` : ""
                }${img ? "" : " — no image yet"}`}
                // Flush: no gap, no radius, no border. The hover ring is drawn
                // inset and raised so it does not shift neighbouring cells.
                className={`group relative overflow-hidden transition focus:z-20 focus:outline-none ${
                  img ? "" : "starfield bg-surface/30"
                } hover:z-10`}
              >
                {img ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={publicUrl(img.thumbKey ?? img.storageKey)}
                    alt=""
                    loading="lazy"
                    className="h-full w-full object-cover transition duration-300 group-hover:brightness-125"
                  />
                ) : (
                  <ObjectPlaceholder
                    type={cell.object.type}
                    seed={cell.object.id}
                    className="h-full w-full p-[12%] text-muted-dim/60 transition duration-300 group-hover:text-muted"
                  />
                )}

                <span className="pointer-events-none absolute inset-0 ring-1 ring-white/0 transition group-hover:ring-accent/70 group-focus:ring-accent" />

                {showLabels && (
                  <span
                    className={`absolute bottom-0.5 left-1 font-mono text-[10px] ${
                      img
                        ? "rounded bg-black/60 px-1 text-foreground/90"
                        : "text-muted-dim"
                    }`}
                  >
                    {cell.object.slug}
                  </span>
                )}

                {cell.imageCount > 1 && (
                  <span className="absolute top-0.5 right-0.5 rounded bg-black/60 px-1 font-mono text-[9px] text-foreground/80">
                    {cell.imageCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {open && openIndex !== null && (
        <ObjectModal
          key={open.object.id}
          cell={open}
          canEdit={canEdit}
          uploadDefaults={uploadDefaults}
          onClose={() => setOpenIndex(null)}
          onPrev={openIndex > 0 ? () => setOpenIndex(openIndex - 1) : undefined}
          onNext={
            openIndex < cells.length - 1
              ? () => setOpenIndex(openIndex + 1)
              : undefined
          }
        />
      )}
    </>
  );
}
