import {
  pgTable,
  text,
  integer,
  boolean,
  timestamp,
  uuid,
  real,
  date,
  primaryKey,
  index,
  uniqueIndex,
  check,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import type { AdapterAccountType } from "next-auth/adapters";
import type { CatalogueId } from "./catalogue";

/**
 * Users.
 *
 * `id`, `name`, `email`, `emailVerified` and `image` are the shape the Auth.js
 * Drizzle adapter expects and writes to directly. `username` and `bio` are
 * ours: username is the public handle in binder URLs (/u/<username>) and is
 * filled in just after Auth.js creates the row, which is why it is nullable.
 */
export const users = pgTable(
  "users",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    name: text("name"),
    email: text("email").unique(),
    emailVerified: timestamp("emailVerified", { mode: "date" }),
    image: text("image"),

    username: text("username"),
    bio: text("bio"),

    /**
     * AI access. The key itself is never stored: it is derived from the user
     * id and this version (see lib/aiKey.ts), so it can be shown again at any
     * time. Rotating bumps the version, which invalidates every earlier key.
     */
    aiKeyVersion: integer("ai_key_version").notNull().default(1),
    /** Set once and never cleared: disabling AI access is permanent. */
    aiDisabledAt: timestamp("ai_disabled_at", { withTimezone: true }),

    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex("users_username_key")
      .on(sql`lower(${t.username})`)
      .where(sql`${t.username} is not null`),
  ],
);

export const accounts = pgTable(
  "accounts",
  {
    userId: text("userId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    type: text("type").$type<AdapterAccountType>().notNull(),
    provider: text("provider").notNull(),
    providerAccountId: text("providerAccountId").notNull(),
    refresh_token: text("refresh_token"),
    access_token: text("access_token"),
    expires_at: integer("expires_at"),
    token_type: text("token_type"),
    scope: text("scope"),
    id_token: text("id_token"),
    session_state: text("session_state"),
  },
  (t) => [
    primaryKey({ columns: [t.provider, t.providerAccountId] }),
    index("accounts_user_idx").on(t.userId),
  ],
);

export const sessions = pgTable("sessions", {
  sessionToken: text("sessionToken").primaryKey(),
  userId: text("userId")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  expires: timestamp("expires", { mode: "date" }).notNull(),
});

export const verificationTokens = pgTable(
  "verificationTokens",
  {
    identifier: text("identifier").notNull(),
    token: text("token").notNull(),
    expires: timestamp("expires", { mode: "date" }).notNull(),
  },
  (t) => [primaryKey({ columns: [t.identifier, t.token] })],
);

/**
 * One row per uploaded image.
 *
 * `messierId` is the catalogue number (1-110) rather than a foreign key - the
 * catalogue is immutable reference data and lives in lib/messier.ts, so there
 * is nothing to join against and nothing that can drift.
 *
 * Capture metadata is all nullable. Stacked deep-sky images generally arrive
 * with EXIF stripped, so most of this gets typed in by hand and people will
 * fill in only what they remember.
 */
export const images = pgTable(
  "images",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    /** Which catalogue the object belongs to; solar 5 is not Messier 5. */
    catalogue: text("catalogue").$type<CatalogueId>().notNull().default("messier"),
    /** Position within that catalogue. */
    objectId: integer("object_id").notNull(),

    // Storage - keys into the R2 bucket, not full URLs, so the public
    // hostname can change without a data migration.
    storageKey: text("storage_key").notNull(),
    thumbKey: text("thumb_key"),
    width: integer("width"),
    height: integer("height"),
    byteSize: integer("byte_size"),

    /** The image shown on the binder grid. At most one per user per object. */
    isSelected: boolean("is_selected").notNull().default(false),

    // Capture details
    capturedAt: date("captured_at"),
    location: text("location"),
    telescope: text("telescope"),
    camera: text("camera"),
    mount: text("mount"),
    filters: text("filters"),
    focalLengthMm: real("focal_length_mm"),
    apertureMm: real("aperture_mm"),
    /** Seconds per sub-exposure */
    subExposureSec: real("sub_exposure_sec"),
    frameCount: integer("frame_count"),
    /** Total integration time in minutes */
    totalIntegrationMin: real("total_integration_min"),
    isoOrGain: text("iso_or_gain"),
    processingSoftware: text("processing_software"),
    notes: text("notes"),

    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("images_user_object_idx").on(t.userId, t.catalogue, t.objectId),
    // At most one selected image per user per object. A partial unique index
    // lets the rest of the rows stay unconstrained.
    uniqueIndex("images_one_selected_per_object")
      .on(t.userId, t.catalogue, t.objectId)
      .where(sql`${t.isSelected}`),
    // The valid range depends on which catalogue the row belongs to.
    check(
      "images_object_id_range",
      sql`(${t.catalogue} = 'messier' AND ${t.objectId} >= 1 AND ${t.objectId} <= 110)
          OR (${t.catalogue} = 'solar' AND ${t.objectId} >= 1 AND ${t.objectId} <= 9)`,
    ),
  ],
);

/**
 * One like per person per image; the composite primary key is the constraint,
 * so a double-click cannot double-count. Both sides cascade, so deleting an
 * image or an account takes its likes with it.
 */
export const likes = pgTable(
  "likes",
  {
    imageId: uuid("image_id")
      .notNull()
      .references(() => images.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.imageId, t.userId] }),
    // Counting likes for a set of images is the hot read.
    index("likes_image_idx").on(t.imageId),
  ],
);

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type Image = typeof images.$inferSelect;
export type Like = typeof likes.$inferSelect;
export type NewImage = typeof images.$inferInsert;
