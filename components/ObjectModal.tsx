"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { BinderCell } from "@/lib/queries";
import type { Image } from "@/lib/schema";
import { OBJECT_TYPE_LABELS, formatDistance } from "@/lib/messier";
import { publicUrl } from "@/lib/images";
import UploadDialog from "./UploadDialog";
import ObjectPlaceholder from "./ObjectPlaceholder";
import type { UploadDefaults } from "@/lib/uploadDefaults";
import { getObservingInfo } from "@/lib/observing";
import { getAge, formatAge, ageBasis } from "@/lib/ages";
import ImageViewer from "./ImageViewer";
import LikeButton from "./LikeButton";

interface Props {
  cell: BinderCell;
  /** False when viewing someone else's binder - hides all mutating actions. */
  canEdit?: boolean;
  /** Setup carried over from previous uploads. */
  uploadDefaults: UploadDefaults;
  /** Liking needs an account; signed out the control links through sign-in. */
  isSignedIn: boolean;
  onClose: () => void;
  onPrev?: () => void;
  onNext?: () => void;
}

/** Only render rows that actually have a value - most fields go unfilled. */
function Detail({ label, value }: { label: string; value: React.ReactNode }) {
  if (value === null || value === undefined || value === "") return null;
  return (
    <div className="flex justify-between gap-4 border-b border-border/60 py-2 text-sm">
      <dt className="shrink-0 text-muted">{label}</dt>
      <dd className="text-right text-foreground">{value}</dd>
    </div>
  );
}

function captureSummary(img: Image): string | null {
  const parts: string[] = [];
  if (img.frameCount && img.subExposureSec) {
    parts.push(`${img.frameCount} × ${img.subExposureSec}s`);
  }
  if (img.totalIntegrationMin) {
    const h = Math.floor(img.totalIntegrationMin / 60);
    const m = Math.round(img.totalIntegrationMin % 60);
    parts.push(h > 0 ? `${h}h ${m}m total` : `${m}m total`);
  }
  return parts.length ? parts.join(" · ") : null;
}

export default function ObjectModal({
  cell,
  canEdit = false,
  uploadDefaults,
  isSignedIn,
  onClose,
  onPrev,
  onNext,
}: Props) {
  const router = useRouter();
  const { object, all } = cell;
  const [activeId, setActiveId] = useState<string | null>(
    cell.selected?.id ?? null,
  );
  const [showUpload, setShowUpload] = useState(false);
  const [showViewer, setShowViewer] = useState(false);
  const [pending, setPending] = useState(false);

  const active = all.find((i) => i.id === activeId) ?? cell.selected ?? null;
  const observing = getObservingInfo(object);
  const age = getAge(object);
  const basis = ageBasis(object.type);

  async function selectActive() {
    if (!active || active.isSelected) return;
    setPending(true);
    await fetch(`/api/images/${active.id}`, { method: "PATCH" });
    setPending(false);
    router.refresh();
  }

  async function removeActive() {
    if (!active) return;
    if (!confirm("Remove this image? This cannot be undone.")) return;
    setPending(true);
    await fetch(`/api/images/${active.id}`, { method: "DELETE" });
    setPending(false);
    setActiveId(null);
    router.refresh();
  }

  // Note: the parent keys this component by object id, so moving to another
  // object remounts it and activeId re-initialises. No reset effect needed.

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      // The upload form and the full-size viewer own the keyboard while they
      // are open. Escape would unmount the form and discard everything typed,
      // and the arrows would jump to another object instead of paging through
      // the viewer's own images.
      if (showUpload || showViewer) return;

      // Never hijack arrows from a field: they move the caret.
      const t = e.target as HTMLElement | null;
      if (
        t &&
        (t.tagName === "INPUT" ||
          t.tagName === "TEXTAREA" ||
          t.tagName === "SELECT" ||
          t.isContentEditable)
      ) {
        return;
      }

      if (e.key === "Escape") onClose();
      if (e.key === "ArrowLeft" && onPrev) onPrev();
      if (e.key === "ArrowRight" && onNext) onNext();
    }
    window.addEventListener("keydown", onKey);
    // Stop the page behind the dialog scrolling with it.
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose, onPrev, onNext, showUpload, showViewer]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/80 p-4 backdrop-blur-sm sm:items-center"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`${object.slug}${object.name ? ` — ${object.name}` : ""}`}
    >
      <div
        className="my-auto w-full max-w-4xl overflow-hidden rounded-xl border border-border bg-surface shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="flex items-start justify-between gap-4 border-b border-border px-5 py-4">
          <div>
            <h2 className="text-xl font-semibold tracking-tight">
              {object.slug}
              {object.name && (
                <span className="ml-2 font-normal text-muted">
                  {object.name}
                </span>
              )}
            </h2>
            <p className="mt-0.5 text-sm text-muted">
              {OBJECT_TYPE_LABELS[object.type]} in {object.constellation}
            </p>
          </div>
          <button
            onClick={onClose}
            aria-label="Close"
            className="rounded-md px-2 py-1 text-2xl leading-none text-muted transition hover:bg-surface-raised hover:text-foreground"
          >
            ×
          </button>
        </header>

        <div className="grid gap-5 p-5 md:grid-cols-[1.6fr_1fr]">
          <div>
            <div className="starfield flex aspect-[4/3] items-center justify-center overflow-hidden rounded-lg border border-border bg-black">
              {active ? (
                <button
                  onClick={() => setShowViewer(true)}
                  aria-label={`View ${object.slug} full size`}
                  className="group h-full w-full"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={publicUrl(active.storageKey)}
                    alt={`${object.slug}${object.name ? ` — ${object.name}` : ""}`}
                    className="h-full w-full object-contain transition group-hover:brightness-110"
                  />
                </button>
              ) : (
                <div className="flex flex-col items-center gap-3">
                  <ObjectPlaceholder
                    type={object.type}
                    seed={object.id}
                    className="h-40 w-40 text-muted-dim/70"
                  />
                  <p className="text-sm text-muted-dim">
                    No image of {object.slug} yet.
                  </p>
                  {observing && (
                    <div className="max-w-xs px-4 text-center">
                      <p className="text-sm text-foreground/80">
                        Best in{" "}
                        <span className="text-accent">{observing.north}</span>{" "}
                        ({observing.northMonths}) from the northern hemisphere,{" "}
                        <span className="text-accent">{observing.south}</span> (
                        {observing.southMonths}) from the southern.
                      </p>
                      <p className="mt-1.5 text-xs text-muted-dim">
                        {observing.bandNote}
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>

            {all.length > 1 && (
              <>
                <p className="mt-4 mb-2 text-xs tracking-wide text-muted uppercase">
                  {all.length} images
                </p>
                <div className="flex flex-wrap gap-2">
                  {all.map((img) => (
                    <button
                      key={img.id}
                      onClick={() => setActiveId(img.id)}
                      title={img.isSelected ? "Selected image" : undefined}
                      className={`relative h-16 w-16 overflow-hidden rounded-md border-2 transition ${
                        img.id === active?.id
                          ? "border-accent"
                          : "border-border hover:border-border-bright"
                      }`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={publicUrl(img.thumbKey ?? img.storageKey)}
                        alt=""
                        className="h-full w-full object-cover"
                      />
                      {img.isSelected && (
                        <span className="absolute right-0.5 bottom-0.5 rounded bg-black/70 px-1 text-[10px] text-accent">
                          ★
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>

          <div>
            <dl>
              <Detail
                label="Type"
                value={OBJECT_TYPE_LABELS[object.type]}
              />
              <Detail label="Constellation" value={object.constellation} />
              <Detail label="Magnitude" value={object.magnitude.toFixed(1)} />
              <Detail
                label="Distance"
                value={formatDistance(object.distanceKly)}
              />
              <Detail
                label="Age"
                value={
                  age ? (
                    <>
                      {formatAge(age.years)}
                      {basis && (
                        <span className="block text-xs text-muted-dim">
                          {basis}
                        </span>
                      )}
                    </>
                  ) : null
                }
              />
              <Detail
                label="Best seen"
                value={observing ? observing.summary : null}
              />
              <Detail label="Sky" value={observing ? observing.bandLabel : null} />
            </dl>

            {active ? (
              <>
                <p className="mt-5 mb-1 text-xs tracking-wide text-muted uppercase">
                  Capture
                </p>
                <dl>
                  <Detail label="Date" value={active.capturedAt} />
                  <Detail label="Location" value={active.location} />
                  <Detail label="Exposure" value={captureSummary(active)} />
                  <Detail label="Telescope" value={active.telescope} />
                  <Detail label="Camera" value={active.camera} />
                  <Detail label="Mount" value={active.mount} />
                  <Detail label="Filters" value={active.filters} />
                  <Detail
                    label="Focal length"
                    value={
                      active.focalLengthMm ? `${active.focalLengthMm} mm` : null
                    }
                  />
                  <Detail label="ISO / gain" value={active.isoOrGain} />
                  <Detail
                    label="Processing"
                    value={active.processingSoftware}
                  />
                </dl>
                {active.notes && (
                  <p className="mt-4 text-sm leading-relaxed text-muted">
                    {active.notes}
                  </p>
                )}
              </>
            ) : (
              <p className="mt-5 text-sm text-muted-dim">
                Once you upload an image of {object.slug}, its capture details
                will show here.
              </p>
            )}

            {active && (
              <div className="mt-6 flex items-center gap-2">
                <LikeButton
                  /* Keyed on the server's values, not just the image id.
                     LikeButton seeds its state from these props and holds an
                     optimistic value thereafter, so without the count in the
                     key a refresh would leave a stale heart - which is exactly
                     what happened to a like applied on return from sign-in. */
                  key={`${active.id}:${active.likeCount}:${active.likedByViewer}`}
                  imageId={active.id}
                  messierId={object.id}
                  likeCount={active.likeCount}
                  liked={active.likedByViewer}
                  isSignedIn={isSignedIn}
                />
                <span className="text-xs text-muted-dim">
                  {active.likeCount === 1 ? "1 like" : `${active.likeCount} likes`}
                </span>
              </div>
            )}

            {active && (
              <button
                onClick={() => setShowViewer(true)}
                className="mt-2 w-full rounded-md border border-border px-3 py-1.5 text-sm text-muted transition hover:border-border-bright hover:text-foreground"
              >
                View full size
              </button>
            )}

            <div
              className={`mt-2 flex-wrap gap-2 ${canEdit ? "flex" : "hidden"}`}
            >
              <button
                onClick={() => setShowUpload(true)}
                className="rounded-md bg-accent px-3 py-1.5 text-sm font-medium text-background"
              >
                Add image
              </button>
              {active && !active.isSelected && (
                <button
                  onClick={selectActive}
                  disabled={pending}
                  className="rounded-md border border-border px-3 py-1.5 text-sm text-muted transition hover:border-border-bright hover:text-foreground disabled:opacity-40"
                >
                  Use on binder
                </button>
              )}
              {active && (
                <button
                  onClick={removeActive}
                  disabled={pending}
                  className="rounded-md px-3 py-1.5 text-sm text-muted-dim transition hover:text-red-400 disabled:opacity-40"
                >
                  Remove
                </button>
              )}
            </div>
          </div>
        </div>

        <footer className="flex items-center justify-between border-t border-border px-5 py-3 text-sm">
          <button
            onClick={onPrev}
            disabled={!onPrev}
            className="rounded-md px-3 py-1.5 text-muted transition enabled:hover:bg-surface-raised enabled:hover:text-foreground disabled:opacity-30"
          >
            ← Previous
          </button>
          <span className="font-mono text-xs text-muted-dim">
            {object.id} / 110
          </span>
          <button
            onClick={onNext}
            disabled={!onNext}
            className="rounded-md px-3 py-1.5 text-muted transition enabled:hover:bg-surface-raised enabled:hover:text-foreground disabled:opacity-30"
          >
            Next →
          </button>
        </footer>
      </div>

      {showViewer && active && (
        <ImageViewer
          object={object}
          images={all.length > 0 ? all : [active]}
          startIndex={Math.max(
            0,
            all.findIndex((i) => i.id === active.id),
          )}
          onClose={() => setShowViewer(false)}
        />
      )}

      {showUpload && (
        <UploadDialog
          object={object}
          hasExisting={all.length > 0}
          defaults={uploadDefaults}
          onClose={() => setShowUpload(false)}
        />
      )}
    </div>
  );
}
