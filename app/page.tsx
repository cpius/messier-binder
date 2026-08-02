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
    // min-h-0 lets the grid child shrink instead of overflowing the column.
    <main className="mx-auto flex w-full max-w-[1800px] min-h-0 flex-1 flex-col px-2 pb-2 sm:px-4 sm:pb-4">
      <BinderHeader
        title={user ? "Your binder" : "Messier Binder"}
        subtitle={
          user
            ? "Click any object to see details or add an image."
            : "All 110 objects in Charles Messier’s catalogue."
        }
        cells={cells}
      />

      {!isDbConfigured && (
        <div className="mb-2 rounded-lg border border-border bg-surface px-3 py-2 text-sm text-muted">
          <strong className="font-medium text-foreground">
            Database not connected.
          </strong>{" "}
          Set <code>DATABASE_URL</code> in <code>.env.local</code>.
        </div>
      )}

      {!user && isDbConfigured && (
        <p className="mb-2 text-sm text-muted">
          <Link href="/signin" className="text-accent hover:underline">
            Sign in
          </Link>{" "}
          to start your own binder and upload images.
        </p>
      )}

      <BinderGrid cells={cells} canEdit={Boolean(user)} />
    </main>
  );
}
