"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Image } from "@/lib/schema";
import type { MessierObject } from "@/lib/messier";
import { publicUrl } from "@/lib/images";

/**
 * Full-screen viewer for the original upload.
 *
 * Two modes: fit the whole frame to the screen, or 1:1 at native resolution
 * with drag to pan. Fit is the default, but 1:1 is the point of the thing -
 * a 3840px frame shown at 900px is throwing away three quarters of what was
 * captured, and fine detail is exactly what astrophotographers want to see.
 */
export default function ImageViewer({
  object,
  images,
  startIndex,
  onClose,
}: {
  object: MessierObject;
  images: Image[];
  startIndex: number;
  onClose: () => void;
}) {
  const [index, setIndex] = useState(startIndex);
  const [zoomed, setZoomed] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; left: number; top: number } | null>(
    null,
  );

  const image = images[index];
  const many = images.length > 1;

  const go = useCallback(
    (delta: number) => {
      setIndex((i) => {
        const next = (i + delta + images.length) % images.length;
        return next;
      });
      setZoomed(false);
    },
    [images.length],
  );

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.stopPropagation();
        onClose();
      }
      if (e.key === "ArrowLeft" && many) go(-1);
      if (e.key === "ArrowRight" && many) go(1);
      if (e.key === " ") {
        e.preventDefault();
        setZoomed((z) => !z);
      }
    }
    // Capture phase so the object modal underneath never sees these keys.
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [onClose, go, many]);

  // Centre the frame when switching into 1:1, so zooming lands on the subject
  // rather than the top-left corner of empty sky.
  useEffect(() => {
    const el = scrollRef.current;
    if (!el || !zoomed) return;
    el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2;
    el.scrollTop = (el.scrollHeight - el.clientHeight) / 2;
  }, [zoomed, index]);

  function onPointerDown(e: React.PointerEvent) {
    const el = scrollRef.current;
    if (!zoomed || !el) return;
    drag.current = {
      x: e.clientX,
      y: e.clientY,
      left: el.scrollLeft,
      top: el.scrollTop,
    };
    (e.target as Element).setPointerCapture?.(e.pointerId);
  }
  function onPointerMove(e: React.PointerEvent) {
    const el = scrollRef.current;
    const d = drag.current;
    if (!d || !el) return;
    el.scrollLeft = d.left - (e.clientX - d.x);
    el.scrollTop = d.top - (e.clientY - d.y);
  }
  function onPointerUp() {
    drag.current = null;
  }

  if (!image) return null;

  const captured = image.capturedAt ? String(image.capturedAt) : null;
  const rig = [image.telescope, image.camera].filter(Boolean).join(" · ");

  return (
    <div
      className="fixed inset-0 z-70 flex flex-col bg-black"
      // This renders inside the object modal's backdrop, so without stopping
      // propagation every click in here - even the zoom toggle - reaches that
      // backdrop's close handler and tears down the viewer and the modal
      // together. Dismissal is via the close button or Escape only.
      onClick={(e) => e.stopPropagation()}
      role="dialog"
      aria-modal="true"
      aria-label={`${object.slug} full size`}
    >
      <header className="flex shrink-0 items-center justify-between gap-4 px-4 py-2 text-sm">
        <div className="min-w-0">
          <span className="font-semibold">{object.slug}</span>
          {object.name && (
            <span className="ml-2 text-muted">{object.name}</span>
          )}
          {many && (
            <span className="ml-3 font-mono text-xs text-muted-dim">
              {index + 1} / {images.length}
            </span>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {image.width && image.height && (
            <span className="hidden font-mono text-xs text-muted-dim sm:inline">
              {image.width} × {image.height}
            </span>
          )}
          <button
            onClick={() => setZoomed((z) => !z)}
            className="rounded-md border border-border px-2.5 py-1 text-xs text-muted transition hover:border-border-bright hover:text-foreground"
          >
            {zoomed ? "Fit to screen" : "Actual size"}
          </button>
          <button
            onClick={onClose}
            aria-label="Close"
            className="rounded-md px-2 text-2xl leading-none text-muted transition hover:text-foreground"
          >
            ×
          </button>
        </div>
      </header>

      <div
        ref={scrollRef}
        // Grab/grabbing is done in CSS rather than from the drag ref: a ref
        // mutation does not re-render, so a ref-driven cursor would never
        // actually change.
        className={`min-h-0 flex-1 ${
          zoomed
            ? "cursor-grab overflow-auto active:cursor-grabbing"
            : "flex items-center justify-center overflow-hidden"
        }`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={publicUrl(image.storageKey)}
          alt={`${object.slug}${object.name ? ` — ${object.name}` : ""}`}
          onClick={() => setZoomed((z) => !z)}
          draggable={false}
          className={
            zoomed
              ? "max-w-none select-none"
              : "max-h-full max-w-full object-contain select-none"
          }
        />
      </div>

      {many && (
        <>
          <button
            onClick={() => go(-1)}
            aria-label="Previous image"
            className="absolute top-1/2 left-2 -translate-y-1/2 rounded-full bg-black/50 px-3 py-2 text-xl text-muted transition hover:text-foreground"
          >
            ‹
          </button>
          <button
            onClick={() => go(1)}
            aria-label="Next image"
            className="absolute top-1/2 right-2 -translate-y-1/2 rounded-full bg-black/50 px-3 py-2 text-xl text-muted transition hover:text-foreground"
          >
            ›
          </button>
        </>
      )}

      <footer className="shrink-0 px-4 py-2 text-xs text-muted-dim">
        {[captured, image.location, rig].filter(Boolean).join(" · ") ||
          "No capture details recorded."}
        <span className="ml-3 hidden sm:inline">
          Click the image or press space to switch between fit and actual size.
        </span>
      </footer>
    </div>
  );
}
