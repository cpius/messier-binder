"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

/**
 * Like control for one image.
 *
 * Signed out, this is a link rather than a button: it carries the image and
 * the object through sign-in as query parameters, so landing back on the page
 * reopens the same object and applies the like. Clicking like and being
 * returned to an unchanged page would make the trip feel pointless.
 */
export default function LikeButton({
  imageId,
  objectId,
  catalogue,
  likeCount,
  liked,
  isSignedIn,
}: {
  imageId: string;
  objectId: number;
  catalogue: string;
  likeCount: number;
  liked: boolean;
  isSignedIn: boolean;
}) {
  const pathname = usePathname();
  const [state, setState] = useState({ liked, count: likeCount });
  const [busy, setBusy] = useState(false);

  const heart = (filled: boolean) => (
    <svg
      viewBox="0 0 24 24"
      className="h-4 w-4"
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth="1.8"
      aria-hidden="true"
    >
      <path d="M12 20.5s-7.5-4.7-7.5-9.7A4.3 4.3 0 0 1 12 8.2a4.3 4.3 0 0 1 7.5 2.6c0 5-7.5 9.7-7.5 9.7Z" />
    </svg>
  );

  if (!isSignedIn) {
    // The catalogue rides along too, or signing in would drop you back on
    // the Messier binder with a solar object id.
    const params = new URLSearchParams({ m: String(objectId), like: imageId });
    if (catalogue !== "messier") params.set("c", catalogue);
    const back = `${pathname}?${params}`;
    return (
      <Link
        href={`/signin?next=${encodeURIComponent(back)}`}
        title="Sign in to like this image"
        className="flex items-center gap-1.5 rounded-md border border-border px-2.5 py-1.5 text-sm text-muted transition hover:border-border-bright hover:text-foreground"
      >
        {heart(false)}
        <span className="font-mono text-xs">{state.count}</span>
      </Link>
    );
  }

  async function toggle() {
    if (busy) return;
    const next = !state.liked;
    const before = state;

    // Optimistic: the round trip is slower than the click feels.
    setState({ liked: next, count: state.count + (next ? 1 : -1) });
    setBusy(true);
    try {
      const res = await fetch("/api/likes", {
        method: next ? "POST" : "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageId }),
      });
      if (!res.ok) throw new Error(String(res.status));
      // Trust the server's count over the optimistic guess: someone else may
      // have liked it in the meantime.
      const data = await res.json();
      setState({ liked: data.liked, count: data.likeCount });
    } catch {
      setState(before);
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      onClick={toggle}
      disabled={busy}
      aria-pressed={state.liked}
      aria-label={state.liked ? "Unlike this image" : "Like this image"}
      className={`flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-sm transition disabled:opacity-60 ${
        state.liked
          ? "border-red-500/50 bg-red-500/10 text-red-400"
          : "border-border text-muted hover:border-border-bright hover:text-foreground"
      }`}
    >
      {heart(state.liked)}
      <span className="font-mono text-xs">{state.count}</span>
    </button>
  );
}
