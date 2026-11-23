import Link from "next/link";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import AiKeyPanel from "@/components/AiKeyPanel";
import { getSessionUser } from "@/lib/auth";
import { aiKeyFor } from "@/lib/aiKey";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Profile — Messier Binder" };

export default async function ProfilePage() {
  // Session only: an AI key must not be able to read itself back from here.
  const user = await getSessionUser();
  if (!user) redirect("/signin?next=/profile");

  return (
    <main className="w-full flex-1 overflow-y-auto">
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-8 px-4 py-8 sm:px-6">
        <section className="flex items-center gap-4">
          {user.image && (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={user.image}
              alt=""
              // Google's avatar host refuses requests that carry a referrer.
              referrerPolicy="no-referrer"
              className="h-14 w-14 rounded-full border border-border"
            />
          )}
          <div className="min-w-0">
            <h1 className="text-xl font-semibold tracking-tight">
              {user.name ?? user.username ?? "Your profile"}
            </h1>
            <p className="truncate text-sm text-muted">
              {user.username && <>@{user.username} · </>}
              {user.email}
            </p>
          </div>
          {user.username && (
            <Link
              href={`/u/${user.username}`}
              className="ml-auto shrink-0 text-sm text-accent hover:underline"
            >
              Your binder
            </Link>
          )}
        </section>

        <section className="rounded-lg border border-border bg-surface p-5">
          <h2 className="font-semibold tracking-tight">AI key</h2>
          <p className="mt-1 mb-5 text-sm text-muted">
            Lets an AI assistant read your binder and add, change or remove
            images on your behalf.
          </p>
          <AiKeyPanel
            aiKey={aiKeyFor(user)}
            disabledAt={user.aiDisabledAt?.toISOString() ?? null}
            origin={await requestOrigin()}
          />
        </section>
      </div>
    </main>
  );
}

/** Where this page was served from, so the instructions point back here. */
async function requestOrigin(): Promise<string> {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "messierbinder.com";
  const proto =
    h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}
