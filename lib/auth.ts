import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { auth } from "@/auth";
import { db } from "./db";
import { users, type User } from "./schema";
import { aiKeyUserId, verifyAiKey } from "./aiKey";

/**
 * The current caller, or null.
 *
 * Everything downstream - upload, thumbnailing, binder scoping - goes through
 * here rather than touching the session directly, so there is exactly one
 * place that decides who the caller is.
 *
 * An AI calls in with `Authorization: Bearer mb_...` instead of a session
 * cookie. When that header is present the key alone decides: a wrong, rotated
 * or disabled key is anonymous, even if a session cookie came along too.
 */
export async function getCurrentUser(): Promise<User | null> {
  if (!db) return null;

  const key = await bearerKey();
  if (key !== null) return userForAiKey(key);

  return getSessionUser();
}

/**
 * The signed-in person, ignoring any AI key.
 *
 * Managing the key itself goes through here, so a key can never be used to
 * read itself back, rotate itself, or switch AI access off for good.
 */
export async function getSessionUser(): Promise<User | null> {
  if (!db) return null;

  const session = await auth();
  const id = session?.user?.id;
  if (!id) return null;

  return findUser(id);
}

/** For write paths, where an anonymous caller is an error rather than a state. */
export async function requireUser(): Promise<User> {
  const user = await getCurrentUser();
  if (!user) {
    throw new Error("Not signed in");
  }
  return user;
}

async function findUser(id: string): Promise<User | null> {
  if (!db) return null;
  const rows = await db.select().from(users).where(eq(users.id, id)).limit(1);
  return rows[0] ?? null;
}

/** The bearer token, or null when the request carries none. */
async function bearerKey(): Promise<string | null> {
  const header = (await headers()).get("authorization");
  if (!header) return null;
  const match = /^Bearer\s+(\S+)\s*$/i.exec(header.trim());
  // A malformed Authorization header is still an attempt to use a key, so it
  // must not fall through to the session cookie.
  return match ? match[1] : "";
}

async function userForAiKey(key: string): Promise<User | null> {
  const userId = aiKeyUserId(key);
  if (!userId) return null;
  const user = await findUser(userId);
  if (!user || !verifyAiKey(key, user)) return null;
  return user;
}
