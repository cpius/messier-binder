import Link from "next/link";
import { auth, signOut } from "@/auth";

export default async function Header() {
  const session = await auth();
  const user = session?.user;

  return (
    <header className="border-b border-border">
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
        <div className="flex items-baseline gap-4">
          <Link href="/" className="font-semibold tracking-tight">
            Messier Binder
          </Link>
          {/* In the global header rather than on the home page alone, so it is
              reachable from anywhere including someone else's binder. */}
          <Link
            href="/top"
            className="text-sm text-muted transition hover:text-foreground"
          >
            Top binders
          </Link>
        </div>

        {user ? (
          <div className="flex items-center gap-3">
            {user.username && (
              <Link
                href={`/u/${user.username}`}
                className="text-sm text-muted transition hover:text-foreground"
              >
                @{user.username}
              </Link>
            )}
            {/* The profile holds the AI key. The avatar is the way in when
                there is one, the word otherwise. */}
            <Link
              href="/profile"
              aria-label="Profile and AI key"
              title="Profile and AI key"
              className="text-sm text-muted transition hover:text-foreground"
            >
              {user.image ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={user.image}
                  alt=""
                  // Google's avatar host refuses requests that carry a referrer.
                  referrerPolicy="no-referrer"
                  className="h-7 w-7 rounded-full border border-border transition hover:border-border-bright"
                />
              ) : (
                "Profile"
              )}
            </Link>
            <form
              action={async () => {
                "use server";
                await signOut({ redirectTo: "/" });
              }}
            >
              <button
                type="submit"
                className="text-sm text-muted transition hover:text-foreground"
              >
                Sign out
              </button>
            </form>
          </div>
        ) : (
          <Link
            href="/signin"
            className="rounded-md border border-border px-3 py-1.5 text-sm text-muted transition hover:border-border-bright hover:text-foreground"
          >
            Sign in
          </Link>
        )}
      </div>
    </header>
  );
}
