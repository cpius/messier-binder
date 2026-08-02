import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import { DrizzleAdapter } from "@auth/drizzle-adapter";
import { eq, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { users, accounts, sessions, verificationTokens } from "@/lib/schema";

/**
 * "mads.dorup@gmail.com" -> "mads-dorup", "Mads D\u00f8rup" -> "mads-dorup"
 *
 * The domain is dropped first, otherwise mads@dorup.dk would become
 * "mads-dorup-dk". Nordic letters are transliterated explicitly because they
 * do not decompose under NFKD - \u00f8 is its own letter, not o plus a mark, so
 * the accent-stripping pass would turn "D\u00f8rup" into "d-rup".
 */
function slugify(input: string): string {
  const localPart = input.includes("@") ? input.split("@")[0] : input;
  const base = localPart
    .toLowerCase()
    .replace(/\u00f8/g, "o")
    .replace(/\u00e6/g, "ae")
    .replace(/\u00e5/g, "aa")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "") // strip combining accents
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 24);
  return base || "observer";
}

/**
 * Auth.js creates the user row without a username, so one is derived here and
 * written straight after. Collisions get a numeric suffix; the unique index on
 * lower(username) is the actual guarantee, this loop just avoids hitting it.
 */
async function assignUsername(userId: string, seed: string) {
  if (!db) return;
  const base = slugify(seed);

  for (let attempt = 0; attempt < 25; attempt++) {
    const candidate = attempt === 0 ? base : `${base}-${attempt + 1}`;
    const taken = await db
      .select({ id: users.id })
      .from(users)
      .where(sql`lower(${users.username}) = ${candidate.toLowerCase()}`)
      .limit(1);
    if (taken.length === 0) {
      try {
        await db
          .update(users)
          .set({ username: candidate })
          .where(eq(users.id, userId));
        return;
      } catch {
        // Lost a race against a concurrent sign-up; try the next suffix.
      }
    }
  }

  // Extremely unlikely. Fall back to something guaranteed free.
  await db
    .update(users)
    .set({ username: `${base}-${userId.slice(0, 8)}` })
    .where(eq(users.id, userId));
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  // db is non-null in every environment that can actually serve requests;
  // lib/db.ts only allows null so the app can boot without DATABASE_URL.
  adapter: DrizzleAdapter(db!, {
    usersTable: users,
    accountsTable: accounts,
    sessionsTable: sessions,
    verificationTokensTable: verificationTokens,
  }),
  providers: [Google],
  session: { strategy: "database" },
  pages: { signIn: "/signin" },
  callbacks: {
    session({ session, user }) {
      // Expose the fields the app actually needs on the client.
      session.user.id = user.id;
      session.user.username = (user as { username?: string | null }).username ?? null;
      return session;
    },
  },
  events: {
    async createUser({ user }) {
      if (!user.id) return;
      await assignUsername(user.id, user.email ?? user.name ?? "observer");
    },
  },
});
