"use client";

import { useState } from "react";
import type { BinderCell } from "@/lib/queries";
import { publicUrl } from "@/lib/images";
import ObjectModal from "./ObjectModal";
import ObjectPlaceholder from "./ObjectPlaceholder";

export default function BinderGrid({
  cells,
  canEdit = false,
}: {
  cells: BinderCell[];
  /** False when viewing someone else's binder - hides all mutating actions. */
  canEdit?: boolean;
}) {
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const open = openIndex !== null ? cells[openIndex] : null;

  return (
    <>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(96px,1fr))] gap-2 sm:gap-3">
        {cells.map((cell, i) => {
          const img = cell.selected;
          return (
            <button
              key={cell.object.id}
              onClick={() => setOpenIndex(i)}
              aria-label={`${cell.object.slug}${
                cell.object.name ? ` — ${cell.object.name}` : ""
              }${img ? "" : " — no image yet"}`}
              className={`group relative aspect-square overflow-hidden rounded-lg border transition focus:ring-2 focus:ring-accent focus:outline-none ${
                img
                  ? "border-border hover:border-border-bright"
                  : "starfield border-border/60 bg-surface/40 hover:border-border-bright"
              }`}
            >
              {img ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={publicUrl(img.thumbKey ?? img.storageKey)}
                  alt=""
                  loading="lazy"
                  className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.04]"
                />
              ) : (
                <ObjectPlaceholder
                  type={cell.object.type}
                  seed={cell.object.id}
                  className="h-full w-full p-2 text-muted-dim/70 transition duration-300 group-hover:text-muted"
                />
              )}

              {/* Number sits bottom-left: always legible on empty cells, and
                  over a scrim once there's an image behind it. */}
              <span
                className={`absolute bottom-1 left-1.5 font-mono text-[11px] ${
                  img
                    ? "rounded bg-black/60 px-1 text-foreground/90"
                    : "text-muted-dim"
                }`}
              >
                {cell.object.slug}
              </span>

              {cell.imageCount > 1 && (
                <span className="absolute top-1 right-1 rounded bg-black/60 px-1 font-mono text-[10px] text-foreground/80">
                  {cell.imageCount}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {open && openIndex !== null && (
        <ObjectModal
          key={open.object.id}
          cell={open}
          canEdit={canEdit}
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
