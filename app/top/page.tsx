import Link from "next/link";
import type { Metadata } from "next";
import { getLeaderboard } from "@/lib/queries";
import { getCurrentUser } from "@/lib/auth";
import CatalogueTabs from "@/components/CatalogueTabs";
import { getCatalogue, parseCatalogue } from "@/lib/catalogue";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Top binders — Messier Binder",
  description: "Who has covered the most of the Messier catalogue.",
};

export default async function TopBinders({
  searchParams,
}: {
  searchParams: Promise<{ c?: string }>;
}) {
  const catalogue = parseCatalogue((await searchParams).c);
  const meta = getCatalogue(catalogue);
  const TOTAL = meta.objects.length;

  const [rows, viewer] = await Promise.all([
    getLeaderboard(catalogue),
    getCurrentUser(),
  ]);

  return (
    // The binder is sized to the viewport and never scrolls, so the document
    // is overflow-hidden. A ranked list does need to scroll, hence its own.
    <main className="min-h-0 flex-1 overflow-y-auto">
      <div className="mx-auto w-full max-w-2xl px-4 py-6 sm:px-6">
        <header className="mb-6">
          <div className="flex items-baseline gap-3">
            <h1 className="text-2xl font-semibold tracking-tight">
              Top binders
            </h1>
            <CatalogueTabs current={catalogue} basePath="/top" />
          </div>
          <p className="mt-1 text-sm text-muted">
            Ranked by how many of the {TOTAL} {meta.label} objects each binder
            covers.
          </p>
        </header>

        {rows.length === 0 ? (
          <p className="rounded-lg border border-border bg-surface px-4 py-6 text-center text-sm text-muted">
            Nobody has uploaded an image yet. Be the first.
          </p>
        ) : (
          <ol className="space-y-1">
            {rows.map((row, i) => {
              const isViewer = viewer?.id === row.id;
              const pct = (row.completed / TOTAL) * 100;
              const label = row.name ?? row.username ?? "Anonymous";

              const inner = (
                <>
                  <span
                    className={`w-7 shrink-0 text-right font-mono text-sm ${
                      i < 3 ? "text-accent" : "text-muted-dim"
                    }`}
                  >
                    {i + 1}
                  </span>

                  {row.avatar ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={row.avatar}
                      alt=""
                      // Google's avatar host refuses requests that carry a referrer.
                      referrerPolicy="no-referrer"
                      className="h-8 w-8 shrink-0 rounded-full border border-border"
                    />
                  ) : (
                    <span className="h-8 w-8 shrink-0 rounded-full border border-border bg-surface-raised" />
                  )}

                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm text-foreground">
                      {label}
                      {isViewer && (
                        <span className="ml-2 text-xs text-muted-dim">you</span>
                      )}
                    </span>
                    <span className="mt-1 block h-1 w-full overflow-hidden rounded-full bg-surface-raised">
                      <span
                        className="block h-full rounded-full bg-accent"
                        style={{ width: `${pct}%` }}
                      />
                    </span>
                  </span>

                  <span className="shrink-0 text-right">
                    <span className="block font-mono text-sm text-foreground">
                      {row.completed}
                      <span className="text-muted-dim"> / {TOTAL}</span>
                    </span>
                    <span className="block font-mono text-[11px] text-muted-dim">
                      {row.uploads} image{row.uploads === 1 ? "" : "s"}
                    </span>
                  </span>
                </>
              );

              const className = `flex items-center gap-3 rounded-lg border px-3 py-2 transition ${
                isViewer
                  ? "border-accent/40 bg-accent/5"
                  : "border-transparent hover:border-border hover:bg-surface"
              }`;

              return (
                <li key={row.id}>
                  {/* A username is needed to link anywhere; it is assigned at
                      sign-up, so this is belt and braces rather than expected. */}
                  {row.username ? (
                    <Link href={catalogue === "messier" ? `/u/${row.username}` : `/u/${row.username}?c=${catalogue}`} className={className}>
                      {inner}
                    </Link>
                  ) : (
                    <div className={className}>{inner}</div>
                  )}
                </li>
              );
            })}
          </ol>
        )}

        <p className="mt-6 text-center text-sm">
          <Link href="/" className="text-accent hover:underline">
            ← Back to the binder
          </Link>
        </p>
      </div>
    </main>
  );
}
