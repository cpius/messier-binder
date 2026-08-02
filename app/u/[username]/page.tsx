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
  const cells = await getBinder(owner.id);
  const isOwner = viewer?.id === owner.id;

  return (
    <main className="mx-auto flex w-full max-w-[1800px] min-h-0 flex-1 flex-col px-2 pb-2 sm:px-4 sm:pb-4">
      <BinderHeader
        title={
          isOwner ? "Your binder" : `${owner.name ?? owner.username}’s binder`
        }
        subtitle={
          owner.bio ?? "A binder of the Messier catalogue, 110 objects deep."
        }
        cells={cells}
      />
      <BinderGrid cells={cells} canEdit={isOwner} />
    </main>
  );
}
