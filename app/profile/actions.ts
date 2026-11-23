"use server";

import { and, eq, isNull, sql } from "drizzle-orm";
import { refresh } from "next/cache";
import { getSessionUser } from "@/lib/auth";
import { requireDb } from "@/lib/db";
import { users } from "@/lib/schema";
import { DISABLE_CONFIRMATION } from "./confirm";

/*
 * Both actions take the session only, never an AI key (getSessionUser, not
 * getCurrentUser), so an AI holding the key cannot rotate it out from under
 * the owner or switch itself off permanently.
 */

/** Issue a new key. The old one stops working at once. */
export async function rotateAiKey(): Promise<void> {
  const user = await getSessionUser();
  if (!user) throw new Error("Not signed in");

  // Incrementing in SQL rather than writing user.aiKeyVersion + 1 means two
  // rotations in flight both take effect instead of landing on one value.
  await requireDb()
    .update(users)
    .set({ aiKeyVersion: sql`${users.aiKeyVersion} + 1` })
    .where(and(eq(users.id, user.id), isNull(users.aiDisabledAt)));

  refresh();
}

/** Turn AI access off. There is deliberately no way to turn it back on. */
export async function disableAiAccess(confirmation: string): Promise<void> {
  const user = await getSessionUser();
  if (!user) throw new Error("Not signed in");

  // Checked here as well as in the form, since an action can be called
  // directly without the form in front of it.
  const typed = String(confirmation ?? "").trim().toLowerCase();
  if (typed !== DISABLE_CONFIRMATION) {
    throw new Error(`Type "${DISABLE_CONFIRMATION}" to confirm.`);
  }

  // The version bump is belt and braces: should the flag ever be cleared by
  // hand in the database, the key that was live before still stays dead.
  await requireDb()
    .update(users)
    .set({
      aiDisabledAt: new Date(),
      aiKeyVersion: sql`${users.aiKeyVersion} + 1`,
    })
    .where(and(eq(users.id, user.id), isNull(users.aiDisabledAt)));

  refresh();
}
