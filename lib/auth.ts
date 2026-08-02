import { eq } from "drizzle-orm";
import { auth } from "@/auth";
import { db } from "./db";
import { users, type User } from "./schema";

/**
 * The current signed-in user, or null.
 *
 * Everything downstream - upload, thumbnailing, binder scoping - goes through
 * here rather than touching the session directly, so there is exactly one
 * place that decides who the caller is.
 */
export async function getCurrentUser(): Promise<User | null> {
  if (!db) return null;

  const session = await auth();
  const id = session?.user?.id;
  if (!id) return null;

  const rows = await db.select().from(users).where(eq(users.id, id)).limit(1);
  return rows[0] ?? null;
}

/** For write paths, where an anonymous caller is an error rather than a state. */
export async function requireUser(): Promise<User> {
  const user = await getCurrentUser();
  if (!user) {
    throw new Error("Not signed in");
  }
  return user;
}
