import Link from "next/link";
import BinderGrid from "@/components/BinderGrid";
import BinderHeader from "@/components/BinderHeader";
import { getBinder } from "@/lib/queries";
import { isDbConfigured } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

// The binder depends on who is asking, so it cannot be statically rendered.
export const dynamic = "force-dynamic";

export default async function Home() {
  const user = await getCurrentUser();
  const cells = await getBinder(user?.id ?? null);

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6">
      <BinderHeader
        title={user ? "Your binder" : "Messier Binder"}
        subtitle={
          user
            ? "Click any object to see details or add an image."
            : "All 110 objects in Charles Messier’s catalogue. Click any cell for details."
        }
        cells={cells}
      />

      {!isDbConfigured && (
        <div className="mb-6 rounded-lg border border-border bg-surface px-4 py-3 text-sm text-muted">
          <strong className="font-medium text-foreground">
            Database not connected.
          </strong>{" "}
          Set <code>DATABASE_URL</code> in <code>.env.local</code>.
        </div>
      )}

      {!user && isDbConfigured && (
        <div className="mb-6 rounded-lg border border-border bg-surface px-4 py-3 text-sm text-muted">
          <Link href="/signin" className="text-accent hover:underline">
            Sign in
          </Link>{" "}
          to start your own binder and upload images.
        </div>
      )}

      <BinderGrid cells={cells} canEdit={Boolean(user)} />
    </main>
  );
}
