import { createHmac, timingSafeEqual } from "node:crypto";
import type { User } from "./schema";

/**
 * AI keys.
 *
 * A key is `mb_<user id>_<signature>`, where the signature is an HMAC over the
 * user id and their current key version, keyed with AUTH_SECRET. Nothing
 * secret is stored in the database, yet the key can be shown on the profile
 * page at any time by deriving it again.
 *
 * - Rotating bumps `aiKeyVersion`, so every earlier key stops verifying.
 * - Disabling sets `aiDisabledAt`, after which no key verifies at all.
 * - Changing AUTH_SECRET changes every user's key, which is the one way to
 *   invalidate them all at once.
 *
 * Server-only: it reads AUTH_SECRET.
 */

const PREFIX = "mb_";

/** 40 hex characters, 160 bits. */
const SIGNATURE_LENGTH = 40;

type KeyOwner = Pick<User, "id" | "aiKeyVersion" | "aiDisabledAt">;

function secret(): string {
  const s = process.env.AUTH_SECRET;
  if (!s) {
    throw new Error("AUTH_SECRET is not set, so AI keys cannot be issued.");
  }
  return s;
}

function signature(userId: string, version: number): string {
  // The label keeps these signatures from ever colliding with any other HMAC
  // made with the same secret.
  return createHmac("sha256", secret())
    .update(`messierbinder-ai-key:${userId}:${version}`)
    .digest("hex")
    .slice(0, SIGNATURE_LENGTH);
}

export function isAiEnabled(user: Pick<User, "aiDisabledAt">): boolean {
  return user.aiDisabledAt === null;
}

/** The user's current key, or null once AI access has been disabled. */
export function aiKeyFor(user: KeyOwner): string | null {
  if (!isAiEnabled(user)) return null;
  return `${PREFIX}${user.id}_${signature(user.id, user.aiKeyVersion)}`;
}

/**
 * The user id a key claims to belong to, or null if it is not shaped like a
 * key. Says nothing about whether the key is valid; see verifyAiKey.
 */
export function aiKeyUserId(key: string): string | null {
  if (!key.startsWith(PREFIX)) return null;
  const body = key.slice(PREFIX.length);
  // The signature is hex, so the last underscore is always the separator.
  const split = body.lastIndexOf("_");
  if (split <= 0) return null;
  if (body.length - split - 1 !== SIGNATURE_LENGTH) return null;
  return body.slice(0, split);
}

/** Whether `key` is this user's current key and AI access is still on. */
export function verifyAiKey(key: string, user: KeyOwner): boolean {
  const expected = aiKeyFor(user);
  if (!expected) return false;
  const a = Buffer.from(key);
  const b = Buffer.from(expected);
  // timingSafeEqual throws on a length mismatch rather than returning false.
  return a.length === b.length && timingSafeEqual(a, b);
}
