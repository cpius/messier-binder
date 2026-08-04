"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { BinderCell } from "@/lib/queries";
import { publicUrl } from "@/lib/images";
import ObjectModal from "./ObjectModal";
import ObjectPlaceholder from "./ObjectPlaceholder";
import { getUploadDefaults } from "@/lib/uploadDefaults";
import BinderFilters from "./BinderFilters";
import type { ObjectType } from "@/lib/messier";
import type { SkyBand } from "@/lib/observing";
import { getSkyBand } from "@/lib/observing";

/**
 * Below this the catalogue number is unreadable and just adds noise, so it is
 * dropped. The button keeps its aria-label either way.
 */
const LABEL_MIN_PX = 46;

interface Layout {
  cols: number;
  cellW: number;
  cellH: number;
}

/**
 * Choose a column count, then fill the width exactly.
 *
 * Every count from 1 to n is tried rather than only the divisors of 110: an
 * exact rectangle is tidier but often much smaller. On a 16:9 desktop, the
 * best exact factor is 11x10, while 15x8 - with a part-filled last row -
 * yields noticeably bigger cells.
 *
 * Sizing cells as squares of that winning dimension left a margin down both
 * sides whenever height was the binding constraint, which is most aspect
 * ratios rather than a rare case: 109px a side at 2560x1160, and the same at
 * 1920x880. So the column width is taken from the box instead, and the height
 * is clamped so cells are never taller than wide and never overflow.
 *
 * Cells come out square when width binds, and modestly wider than tall when
 * height does - about 9% at 2560x1160. Images are object-cover so they simply
 * crop a little differently.
 */
function bestLayout(width: number, height: number, n: number): Layout {
  if (n === 0) return { cols: 1, cellW: 0, cellH: 0 };

  let cols = 1;
  let bestSquare = 0;
  for (let c = 1; c <= n; c++) {
    const rows = Math.ceil(n / c);
    const square = Math.min(width / c, height / rows);
    if (square > bestSquare) {
      bestSquare = square;
      cols = c;
    }
  }

  const rows = Math.ceil(n / cols);
  return { cols, cellW: width / cols, cellH: Math.min(width / cols, height / rows) };
}

export default function BinderGrid({
  cells,
  canEdit = false,
  isSignedIn = false,
}: {
  cells: BinderCell[];
  /** False when viewing someone else's binder - hides all mutating actions. */
  canEdit?: boolean;
  /** Anyone signed in can like, including on someone else's binder. */
  isSignedIn?: boolean;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  // ?m=<catalogue number> opens that object. Read once as initial state rather
  // than synced both ways: prev/next and the filters drive it from here on,
  // and a two-way binding would fight them.
  const [openIndex, setOpenIndex] = useState<number | null>(() => {
    const m = Number(searchParams.get("m"));
    if (!m) return null;
    const i = cells.findIndex((c) => c.object.id === m);
    return i >= 0 ? i : null;
  });
  const [types, setTypes] = useState<Set<ObjectType>>(new Set());
  const [bands, setBands] = useState<Set<SkyBand>>(new Set());
  const boxRef = useRef<HTMLDivElement>(null);
  // Rendered at zero until measured, so nothing flashes at the wrong size.
  const [layout, setLayout] = useState<Layout>({
    cols: 11,
    cellW: 0,
    cellH: 0,
  });


  // Derived from the binder already in memory, so reusing a previous setup
  // costs no extra request. useMemo because it walks every image.
  const uploadDefaults = useMemo(() => getUploadDefaults(cells), [cells]);

  // An empty set means "no filter" rather than "match nothing", so the
  // default state shows everything.
  const visible = useMemo(
    () =>
      cells.filter((c) => {
        if (types.size > 0 && !types.has(c.object.type)) return false;
        if (bands.size > 0) {
          const band = getSkyBand(c.object);
          if (!band || !bands.has(band)) return false;
        }
        return true;
      }),
    [cells, types, bands],
  );

  // Counts come from the full catalogue, not the filtered view, so the
  // numbers on the chips do not shift as filters are applied.
  const { typeCounts, bandCounts } = useMemo(() => {
    const t: Record<string, number> = {};
    const b: Record<string, number> = {};
    for (const c of cells) {
      t[c.object.type] = (t[c.object.type] ?? 0) + 1;
      const band = getSkyBand(c.object);
      if (band) b[band] = (b[band] ?? 0) + 1;
    }
    return { typeCounts: t, bandCounts: b };
  }, [cells]);

  // openIndex points into `visible`, so any change to it would leave the open
  // modal on a different object. Closing is the honest response.
  function toggleType(t: ObjectType) {
    setOpenIndex(null);
    setTypes((prev) => {
      const next = new Set(prev);
      if (!next.delete(t)) next.add(t);
      return next;
    });
  }
  function toggleBand(b: SkyBand) {
    setOpenIndex(null);
    setBands((prev) => {
      const next = new Set(prev);
      if (!next.delete(b)) next.add(b);
      return next;
    });
  }
  function clearFilters() {
    setOpenIndex(null);
    setTypes(new Set());
    setBands(new Set());
  }

  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;

    const measure = () => {
      const { width, height } = el.getBoundingClientRect();
      if (width < 1 || height < 1) return;
      const next = bestLayout(width, height, visible.length);
      setLayout((prev) =>
        prev.cols === next.cols &&
        Math.abs(prev.cellW - next.cellW) < 0.5 &&
        Math.abs(prev.cellH - next.cellH) < 0.5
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
  }, [visible.length]);

  // A like clicked while signed out is carried through sign-in as ?like=,
  // and applied on the way back so the trip actually accomplishes something.
  const pendingLike = searchParams.get("like");
  useEffect(() => {
    if (!pendingLike || !isSignedIn) return;
    let cancelled = false;
    (async () => {
      try {
        await fetch("/api/likes", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ imageId: pendingLike }),
        });
      } catch {
        // Nothing useful to say here; the heart simply stays empty.
      }
      if (cancelled) return;
      // Drop ?like= so a reload does not replay it, keeping ?m= so the object
      // stays open, then re-render with the like counted.
      const m = searchParams.get("m");
      router.replace(m ? `${pathname}?m=${m}` : pathname, { scroll: false });
      router.refresh();
    })();
    return () => {
      cancelled = true;
    };
  }, [pendingLike, isSignedIn, pathname, router, searchParams]);

  const open = openIndex !== null ? visible[openIndex] : null;
  const { cols, cellW, cellH } = layout;
  const showLabels = Math.min(cellW, cellH) >= LABEL_MIN_PX;

  return (
    <>
      <BinderFilters
        types={types}
        bands={bands}
        typeCounts={typeCounts}
        bandCounts={bandCounts}
        visible={visible.length}
        total={cells.length}
        onToggleType={toggleType}
        onToggleBand={toggleBand}
        onClear={clearFilters}
      />

      <div ref={boxRef} className="min-h-0 w-full flex-1 overflow-hidden">
        <div
          className="grid h-full content-center justify-center"
          style={{
            gridTemplateColumns: `repeat(${cols}, ${cellW}px)`,
            visibility: cellW > 0 ? "visible" : "hidden",
          }}
        >
          {visible.map((cell, i) => {
            const img = cell.selected;
            return (
              <button
                key={cell.object.id}
                onClick={() => setOpenIndex(i)}
                style={{ width: cellW, height: cellH }}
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

        {visible.length === 0 && (
          <div className="flex h-full items-center justify-center">
            <p className="text-sm text-muted">
              No objects match those filters.
            </p>
          </div>
        )}
      </div>

      {open && openIndex !== null && (
        <ObjectModal
          key={open.object.id}
          cell={open}
          canEdit={canEdit}
          isSignedIn={isSignedIn}
          uploadDefaults={uploadDefaults}
          onClose={() => setOpenIndex(null)}
          onPrev={openIndex > 0 ? () => setOpenIndex(openIndex - 1) : undefined}
          onNext={
            openIndex < visible.length - 1
              ? () => setOpenIndex(openIndex + 1)
              : undefined
          }
        />
      )}
    </>
  );
}
