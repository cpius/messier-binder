import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import BinderGrid from "@/components/BinderGrid";
import BinderHeader from "@/components/BinderHeader";
import { getBinder, getUserByUsername } from "@/lib/queries";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ username: string }>;
}): Promise<Metadata> {
  const { username } = await params;
  const user = await getUserByUsername(username);
  if (!user) return { title: "Not found — Messier Binder" };
  return {
    title: `${user.name ?? user.username} — Messier Binder`,
    description: `${user.name ?? user.username}'s binder of the Messier catalogue.`,
  };
}

export default async function UserBinder({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;
  const owner = await getUserByUsername(username);
  if (!owner) notFound();

  const viewer = await getCurrentUser();
  const cells = await getBinder(owner.id, viewer?.id ?? null);
  const isOwner = viewer?.id === owner.id;

  /**
   * The invite only makes sense to someone who has not got a binder already.
   * A signed-in visitor gets the same green button pointing at their own,
   * since telling them to create one they already have would be nonsense.
   */
  const invite = isOwner ? null : (
    <Link
      href={viewer ? "/" : "/signin"}
      className="rounded-md bg-success px-3 py-1.5 text-sm font-medium whitespace-nowrap text-background transition hover:brightness-110"
    >
      {viewer ? "Your binder" : "Create your own binder"}
    </Link>
  );

  return (
    <main className="flex w-full min-h-0 flex-1 flex-col">
      <BinderHeader
        title={
          isOwner ? "Your binder" : `${owner.name ?? owner.username}’s binder`
        }
        subtitle={
          owner.bio ?? "A binder of the Messier catalogue, 110 objects deep."
        }
        cells={cells}
        action={invite}
      />
      <BinderGrid
        cells={cells}
        canEdit={isOwner}
        isSignedIn={Boolean(viewer)}
      />
    </main>
  );
}
