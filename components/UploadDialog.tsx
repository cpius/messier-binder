"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { MessierObject } from "@/lib/messier";

interface Props {
  object: MessierObject;
  /** True when the object already has images, so selecting is a real choice. */
  hasExisting: boolean;
  onClose: () => void;
}

type Stage = "idle" | "uploading" | "processing";

function Field({
  label,
  name,
  placeholder,
  type = "text",
  step,
}: {
  label: string;
  name: string;
  placeholder?: string;
  type?: string;
  step?: string;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs text-muted">{label}</span>
      <input
        name={name}
        type={type}
        step={step}
        placeholder={placeholder}
        className="w-full rounded-md border border-border bg-background px-2.5 py-1.5 text-sm text-foreground placeholder:text-muted-dim focus:border-accent focus:outline-none"
      />
    </label>
  );
}

export default function UploadDialog({ object, hasExisting, onClose }: Props) {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [stage, setStage] = useState<Stage>("idle");
  const [error, setError] = useState<string | null>(null);

  const busy = stage !== "idle";

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    if (!file) {
      setError("Choose an image first.");
      return;
    }

    const form = new FormData(e.currentTarget);

    try {
      setStage("uploading");

      const presignRes = await fetch("/api/upload/presign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messierId: object.id,
          contentType: file.type,
        }),
      });
      const presign = await presignRes.json();
      if (!presignRes.ok) throw new Error(presign.error ?? "Could not start upload");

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
        messierId: object.id,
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
      onClick={busy ? undefined : onClose}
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
              Image (JPEG, PNG, WebP or TIFF)
            </span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/tiff"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              className="w-full text-sm text-muted file:mr-3 file:rounded-md file:border-0 file:bg-surface-raised file:px-3 file:py-1.5 file:text-sm file:text-foreground hover:file:bg-border"
            />
            {file && (
              <span className="mt-1 block text-xs text-muted-dim">
                {file.name} · {(file.size / 1024 / 1024).toFixed(1)} MB
              </span>
            )}
          </label>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Date taken" name="capturedAt" type="date" />
            <Field label="Location" name="location" placeholder="Møn, DK" />
            <Field label="Telescope" name="telescope" placeholder="SW 200PDS" />
            <Field label="Camera" name="camera" placeholder="ASI533MC" />
            <Field label="Mount" name="mount" placeholder="EQ6-R Pro" />
            <Field label="Filters" name="filters" placeholder="L-eXtreme" />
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
            />
            <Field label="ISO / gain" name="isoOrGain" placeholder="Gain 100" />
            <Field
              label="Processing"
              name="processingSoftware"
              placeholder="Siril, PixInsight"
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
