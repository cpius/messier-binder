"use client";

import { useState, useTransition } from "react";
import { disableAiAccess, rotateAiKey } from "@/app/profile/actions";
import { DISABLE_CONFIRMATION } from "@/app/profile/confirm";

/**
 * The AI key, shown in full and always: the owner asked for it to stay
 * visible rather than be revealed once and hidden. Rotating replaces it;
 * disabling removes it for good.
 */
export default function AiKeyPanel({
  aiKey,
  disabledAt,
  origin,
}: {
  /** Null once AI access has been disabled. */
  aiKey: string | null;
  disabledAt: string | null;
  origin: string;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [typed, setTyped] = useState("");

  function run(action: () => Promise<void>) {
    setError(null);
    startTransition(async () => {
      try {
        await action();
      } catch (e) {
        setError(e instanceof Error ? e.message : "Something went wrong.");
      }
    });
  }

  if (!aiKey) {
    return (
      <p className="text-sm text-muted">
        AI access was switched off
        {disabledAt ? ` on ${formatDate(disabledAt)}` : ""}. It cannot be
        switched back on, and no key will work for this account.
      </p>
    );
  }

  const instructions = [
    `You can work with my Messier Binder at ${origin}.`,
    `Read ${origin}/api/ai first; it explains the API.`,
    "Authenticate every request with this header:",
    `Authorization: Bearer ${aiKey}`,
  ].join("\n");

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <div className="flex items-start gap-2">
          <code className="min-w-0 flex-1 rounded-md border border-border bg-background px-3 py-2 font-mono text-sm break-all select-all">
            {aiKey}
          </code>
          <CopyButton text={aiKey} label="Copy key" />
        </div>
        <p className="text-sm text-muted">
          Anyone holding this key can add, change and delete images in your
          binder. Keep it to AIs you trust.
        </p>
      </div>

      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-sm font-medium">Instructions for your AI</h3>
          <CopyButton text={instructions} label="Copy" />
        </div>
        <pre className="rounded-md border border-border bg-background px-3 py-2 font-mono text-xs whitespace-pre-wrap break-all text-muted">
          {instructions}
        </pre>
        <p className="text-sm text-muted">
          Paste this into Claude or another assistant that can make web
          requests.
        </p>
      </div>

      <div className="flex flex-col gap-2 border-t border-border pt-5">
        <h3 className="text-sm font-medium">Rotate key</h3>
        <p className="text-sm text-muted">
          Issues a new key. The current one stops working straight away.
        </p>
        <div>
          <button
            type="button"
            disabled={pending}
            onClick={() => {
              if (
                confirm(
                  "Rotate the AI key? Anything using the current key will stop working.",
                )
              ) {
                run(rotateAiKey);
              }
            }}
            className="rounded-md border border-border px-3 py-1.5 text-sm transition hover:border-border-bright hover:bg-surface-raised disabled:opacity-40"
          >
            {pending ? "Working…" : "Rotate key"}
          </button>
        </div>
      </div>

      <form
        className="flex flex-col gap-2 border-t border-border pt-5"
        onSubmit={(e) => {
          e.preventDefault();
          run(() => disableAiAccess(typed));
        }}
      >
        <h3 className="text-sm font-medium text-red-300">
          Disable AI access permanently
        </h3>
        <p className="text-sm text-muted">
          Switches AI access off for this account for good. The key stops
          working and cannot be replaced, rotated or switched back on. Type{" "}
          <strong className="font-mono text-foreground">
            {DISABLE_CONFIRMATION}
          </strong>{" "}
          to confirm.
        </p>
        <div className="flex flex-wrap gap-2">
          <input
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            aria-label={`Type ${DISABLE_CONFIRMATION} to confirm`}
            autoComplete="off"
            spellCheck={false}
            className="w-40 rounded-md border border-border bg-background px-3 py-1.5 font-mono text-sm outline-none focus:border-border-bright"
          />
          <button
            type="submit"
            disabled={
              pending ||
              typed.trim().toLowerCase() !== DISABLE_CONFIRMATION
            }
            className="rounded-md border border-red-900/60 bg-red-950/40 px-3 py-1.5 text-sm text-red-300 transition hover:bg-red-950/70 disabled:opacity-40"
          >
            Disable permanently
          </button>
        </div>
      </form>

      {error && (
        <p className="rounded-md border border-red-900/60 bg-red-950/40 px-3 py-2 text-sm text-red-300">
          {error}
        </p>
      )}
    </div>
  );
}

function CopyButton({ text, label }: { text: string; label: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        } catch {
          // Clipboard refused (insecure origin or denied); the text is
          // selectable, so it can still be copied by hand.
        }
      }}
      className="shrink-0 rounded-md border border-border px-3 py-1.5 text-sm text-muted transition hover:border-border-bright hover:text-foreground"
    >
      {copied ? "Copied" : label}
    </button>
  );
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}
