import Link from "next/link";
import BinderGrid from "@/components/BinderGrid";
import BinderHeader from "@/components/BinderHeader";
import CatalogueTabs from "@/components/CatalogueTabs";
import { getBinder } from "@/lib/queries";
import { isDbConfigured } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { getCatalogue, parseCatalogue } from "@/lib/catalogue";

// The binder depends on who is asking, so it cannot be statically rendered.
export const dynamic = "force-dynamic";

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ c?: string }>;
}) {
  const { c } = await searchParams;
  const catalogue = parseCatalogue(c);
  const meta = getCatalogue(catalogue);

  const user = await getCurrentUser();
  const cells = await getBinder(user?.id ?? null, user?.id ?? null, catalogue);

  return (
    // No padding or max-width here: the grid runs edge to edge. The header
    // and any notices pad themselves instead.
    // min-h-0 lets the grid child shrink instead of overflowing the column.
    <main className="flex w-full min-h-0 flex-1 flex-col">
      <BinderHeader
        title={user ? "Your binder" : meta.title}
        subtitle={
          user ? "Click any object to see details or add an image." : meta.subtitle
        }
        cells={cells}
        tabs={<CatalogueTabs current={catalogue} basePath="/" />}
      />

      {!isDbConfigured && (
        <div className="mx-3 mb-2 rounded-lg border border-border bg-surface px-3 py-2 text-sm text-muted sm:mx-5">
          <strong className="font-medium text-foreground">
            Database not connected.
          </strong>{" "}
          Set <code>DATABASE_URL</code> in <code>.env.local</code>.
        </div>
      )}

      {!user && isDbConfigured && (
        <p className="mb-2 px-3 text-sm text-muted sm:px-5">
          <Link href="/signin" className="text-accent hover:underline">
            Sign in
          </Link>{" "}
          to start your own binder and upload images.
        </p>
      )}

      <BinderGrid
        cells={cells}
        canEdit={Boolean(user)}
        isSignedIn={Boolean(user)}
      />
    </main>
  );
}
