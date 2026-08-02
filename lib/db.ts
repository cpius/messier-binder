import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema";

const connectionString = process.env.DATABASE_URL;

/**
 * Neon isn't provisioned yet, so the app has to be able to boot without it.
 * Anything that reads from the database checks this first and falls back to
 * an empty binder rather than throwing.
 */
export const isDbConfigured = Boolean(connectionString);

export const db = connectionString
  ? drizzle(neon(connectionString), { schema })
  : null;

/** Use where a missing database is a genuine error, e.g. in write paths. */
export function requireDb() {
  if (!db) {
    throw new Error(
      "DATABASE_URL is not set. Create a Neon database and add its connection string to .env.local.",
    );
  }
  return db;
}
