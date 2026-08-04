"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { BinderObject } from "@/lib/catalogue";
import type { UploadDefaults } from "@/lib/uploadDefaults";
import { MAX_UPLOAD_BYTES, formatBytes } from "@/lib/limits";

interface Props {
  object: BinderObject;
  /** True when the object already has images, so selecting is a real choice. */
  hasExisting: boolean;
  /** Setup carried over from previous uploads. */
  defaults: UploadDefaults;
  onClose: () => void;
}

type Stage = "idle" | "uploading" | "processing";

function Field({
  label,
  name,
  placeholder,
  type = "text",
  step,
  defaultValue,
  suggestions,
}: {
  label: string;
  name: string;
  placeholder?: string;
  type?: string;
  step?: string;
  defaultValue?: string;
  suggestions?: string[];
}) {
  const listId = suggestions?.length ? `sug-${name}` : undefined;
  return (
    <label className="block">
      <span className="mb-1 block text-xs text-muted">{label}</span>
      <input
        name={name}
        type={type}
        step={step}
        placeholder={placeholder}
        defaultValue={defaultValue}
        list={listId}
        // Autocomplete is off so the browser's own history does not compete
        // with the pick-list of values actually used in this binder.
        autoComplete="off"
        className="w-full rounded-md border border-border bg-background px-2.5 py-1.5 text-sm text-foreground placeholder:text-muted-dim focus:border-accent focus:outline-none"
      />
      {listId && (
        <datalist id={listId}>
          {suggestions!.map((s) => (
            <option key={s} value={s} />
          ))}
        </datalist>
      )}
    </label>
  );
}

export default function UploadDialog({
  object,
  hasExisting,
  defaults,
  onClose,
}: Props) {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [stage, setStage] = useState<Stage>("idle");
  const [error, setError] = useState<string | null>(null);
  // Remounts the setup fields so defaultValue re-applies when cleared/restored.
  const [prefill, setPrefill] = useState(true);
  const [formKey, setFormKey] = useState(0);

  const busy = stage !== "idle";
  const d = prefill ? defaults.values : {};
  const s = defaults.suggestions;
  const hasDefaults = Object.keys(defaults.values).length > 0;

  function togglePrefill() {
    setPrefill((p) => !p);
    setFormKey((k) => k + 1);
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    if (!file) {
      setError("Choose an image first.");
      return;
    }
    // The server enforces this too - and binds it into the upload signature -
    // but failing here saves a pointless round trip.
    if (file.size > MAX_UPLOAD_BYTES) {
      setError(
        `That image is ${formatBytes(file.size)}. The limit is ${formatBytes(MAX_UPLOAD_BYTES)}.`,
      );
      return;
    }

    const form = new FormData(e.currentTarget);

    try {
      setStage("uploading");

      const presignRes = await fetch("/api/upload/presign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          catalogue: object.catalogue,
          objectId: object.id,
          contentType: file.type,
          byteSize: file.size,
        }),
      });
      const presign = await presignRes.json();
      if (!presignRes.ok)
        throw new Error(presign.error ?? "Could not start upload");

      // Straight to R2 - never through the serverless function.
      const put = await fetch(presign.uploadUrl, {
        method: "PUT",
        headers: { "Content-Type": file.type },
        body: file,
      });
      if (!put.ok) {
        throw new Error(`Upload to storage failed (${put.status})`);
      }

      setStage("processing");

      const body: Record<string, unknown> = {
        imageId: presign.imageId,
        catalogue: object.catalogue,
        objectId: object.id,
        storageKey: presign.key,
        makeSelected: form.get("makeSelected") === "on",
      };
      for (const [k, v] of form.entries()) {
        if (k === "makeSelected") continue;
        if (typeof v === "string" && v.trim() !== "") body[k] = v.trim();
      }

      const saveRes = await fetch("/api/images", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const saved = await saveRes.json();
      if (!saveRes.ok) throw new Error(saved.error ?? "Could not save image");

      router.refresh();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
      setStage("idle");
    }
  }

  return (
    <div
      className="fixed inset-0 z-60 flex items-start justify-center overflow-y-auto bg-black/85 p-4 backdrop-blur-sm sm:items-center"
      // Clicking the backdrop does nothing on purpose. This form holds typed
      // capture details, and dismissing it would discard them. Also stops the
      // click reaching the object modal's backdrop underneath, which would
      // otherwise unmount this form and lose the same data.
      onClick={(e) => e.stopPropagation()}
      role="dialog"
      aria-modal="true"
      aria-label={`Add an image of ${object.slug}`}
    >
      <form
        onSubmit={onSubmit}
        onClick={(e) => e.stopPropagation()}
        className="my-auto w-full max-w-lg rounded-xl border border-border bg-surface shadow-2xl"
      >
        <header className="flex items-center justify-between border-b border-border px-5 py-4">
          <h3 className="font-semibold">
            Add an image of {object.slug}
            {object.name && (
              <span className="ml-2 font-normal text-muted">{object.name}</span>
            )}
          </h3>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            aria-label="Close"
            className="rounded-md px-2 text-2xl leading-none text-muted hover:text-foreground disabled:opacity-40"
          >
            ×
          </button>
        </header>

        <div className="space-y-4 p-5">
          <label className="block">
            <span className="mb-1 block text-xs text-muted">
              Image (JPEG, PNG, WebP or TIFF, up to{" "}
              {formatBytes(MAX_UPLOAD_BYTES)})
            </span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/tiff"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              className="w-full text-sm text-muted file:mr-3 file:rounded-md file:border-0 file:bg-surface-raised file:px-3 file:py-1.5 file:text-sm file:text-foreground hover:file:bg-border"
            />
            {file && (
              <span
                className={`mt-1 block text-xs ${
                  file.size > MAX_UPLOAD_BYTES ? "text-red-400" : "text-muted-dim"
                }`}
              >
                {file.name} · {formatBytes(file.size)}
                {file.size > MAX_UPLOAD_BYTES &&
                  ` — over the ${formatBytes(MAX_UPLOAD_BYTES)} limit`}
              </span>
            )}
          </label>

          {hasDefaults && (
            <div className="flex items-center justify-between gap-3 rounded-md border border-border bg-surface-raised px-3 py-2">
              <p className="text-xs text-muted">
                {prefill ? (
                  <>
                    Equipment filled in from your last upload
                    {defaults.sourceLabel && (
                      <span className="text-muted-dim">
                        {" "}
                        ({defaults.sourceLabel})
                      </span>
                    )}
                    .
                  </>
                ) : (
                  <>Equipment cleared. Start from blank fields.</>
                )}
              </p>
              <button
                type="button"
                onClick={togglePrefill}
                className="shrink-0 rounded border border-border px-2 py-1 text-xs text-muted transition hover:border-border-bright hover:text-foreground"
              >
                {prefill ? "Clear" : "Restore"}
              </button>
            </div>
          )}

          <div key={formKey} className="grid grid-cols-2 gap-3">
            <Field label="Date taken" name="capturedAt" type="date" />
            <Field
              label="Location"
              name="location"
              placeholder="Møn, DK"
              defaultValue={d.location}
              suggestions={s.location}
            />
            <Field
              label="Telescope"
              name="telescope"
              placeholder="SW 200PDS"
              defaultValue={d.telescope}
              suggestions={s.telescope}
            />
            <Field
              label="Camera"
              name="camera"
              placeholder="ASI533MC"
              defaultValue={d.camera}
              suggestions={s.camera}
            />
            <Field
              label="Mount"
              name="mount"
              placeholder="EQ6-R Pro"
              defaultValue={d.mount}
              suggestions={s.mount}
            />
            <Field
              label="Filters"
              name="filters"
              placeholder="L-eXtreme"
              defaultValue={d.filters}
              suggestions={s.filters}
            />
            <Field
              label="Sub length (s)"
              name="subExposureSec"
              type="number"
              step="any"
              placeholder="180"
            />
            <Field
              label="Frames"
              name="frameCount"
              type="number"
              placeholder="60"
            />
            <Field
              label="Total integration (min)"
              name="totalIntegrationMin"
              type="number"
              step="any"
              placeholder="180"
            />
            <Field
              label="Focal length (mm)"
              name="focalLengthMm"
              type="number"
              step="any"
              placeholder="1000"
              defaultValue={d.focalLengthMm}
            />
            <Field
              label="ISO / gain"
              name="isoOrGain"
              placeholder="Gain 100"
              defaultValue={d.isoOrGain}
              suggestions={s.isoOrGain}
            />
            <Field
              label="Processing"
              name="processingSoftware"
              placeholder="Siril, PixInsight"
              defaultValue={d.processingSoftware}
              suggestions={s.processingSoftware}
            />
          </div>

          <label className="block">
            <span className="mb-1 block text-xs text-muted">Notes</span>
            <textarea
              name="notes"
              rows={2}
              className="w-full rounded-md border border-border bg-background px-2.5 py-1.5 text-sm text-foreground placeholder:text-muted-dim focus:border-accent focus:outline-none"
              placeholder="Seeing, moon phase, anything worth remembering"
            />
          </label>

          {hasExisting && (
            <label className="flex items-center gap-2 text-sm text-muted">
              <input
                type="checkbox"
                name="makeSelected"
                className="accent-[var(--accent)]"
              />
              Use this as the image shown on the binder
            </label>
          )}

          {error && (
            <p className="rounded-md border border-red-900/60 bg-red-950/40 px-3 py-2 text-sm text-red-300">
              {error}
            </p>
          )}
        </div>

        <footer className="flex items-center justify-end gap-2 border-t border-border px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="rounded-md px-3 py-1.5 text-sm text-muted hover:text-foreground disabled:opacity-40"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={busy || !file}
            className="rounded-md bg-accent px-4 py-1.5 text-sm font-medium text-background disabled:opacity-40"
          >
            {stage === "uploading"
              ? "Uploading…"
              : stage === "processing"
                ? "Processing…"
                : "Add image"}
          </button>
        </footer>
      </form>
    </div>
  );
}
