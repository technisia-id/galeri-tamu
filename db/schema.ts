import {
  boolean,
  date,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  smallint,
  text,
  timestamp,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import { ulid } from "ulid";
import { DEFAULT_PLAN, PLAN_IDS, PLANS } from "../lib/plans";
import { DEFAULT_SLIDESHOW_SETTINGS, type SlideshowSettings } from "../lib/slideshow";

// ---------- enum ----------

export const planEnum = pgEnum("plan_t", PLAN_IDS);
export const moderationEnum = pgEnum("moderation_t", ["auto", "manual"]);
export const photoStatusEnum = pgEnum("photo_status_t", [
  "uploading",
  "processing",
  "pending",
  "approved",
  "hidden",
  "failed",
]);
export const paymentStatusEnum = pgEnum("payment_t", ["pending", "paid", "expired", "failed"]);

// ---------- organizer (akun dari Clerk) ----------

/**
 * Salinan lokal user Clerk, supaya events/payments punya FK. `id` = user ID Clerk (`user_...`).
 * Baris dibuat saat organizer pertama kali membuka dashboard (lihat lib/session.ts).
 * Email tidak unik di sini: Clerk yang menjamin keunikan, dan akun Clerk yang dihapus lalu
 * dibuat ulang dengan email sama mendapat ID baru.
 */
export const users = pgTable("users", {
  id: text("id").primaryKey(),
  name: text("name"),
  email: text("email"),
  image: text("image"),
});

// ---------- domain ----------

// Tipe + default ada di lib/slideshow.ts (dipakai juga di klien).
export type { SlideshowSettings } from "../lib/slideshow";

export const events = pgTable(
  "events",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => ulid()),
    ownerId: text("owner_id")
      .notNull()
      .references(() => users.id),
    name: varchar("name", { length: 120 }).notNull(),
    slug: varchar("slug", { length: 60 }).notNull().unique(),
    eventDate: date("event_date", { mode: "string" }).notNull(),
    coverKey: text("cover_key"),
    plan: planEnum("plan").notNull().default(DEFAULT_PLAN),
    photoLimit: integer("photo_limit").notNull().default(PLANS[DEFAULT_PLAN].photoLimit),
    moderationMode: moderationEnum("moderation_mode").notNull().default("auto"),
    uploadOpen: boolean("upload_open").notNull().default(true),
    /** Album publik /e/[slug]/album. Organizer bisa mematikannya. */
    albumEnabled: boolean("album_enabled").notNull().default(true),
    storageExpiresAt: timestamp("storage_expires_at", { withTimezone: true }),
    slideshowSettings: jsonb("slideshow_settings")
      .$type<SlideshowSettings>()
      .notNull()
      .default(DEFAULT_SLIDESHOW_SETTINGS),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  // Daftar event di dashboard: WHERE owner_id = ? ORDER BY created_at DESC
  (t) => [index("idx_events_owner").on(t.ownerId, t.createdAt)],
);

export const photos = pgTable(
  "photos",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => ulid()),
    eventId: text("event_id")
      .notNull()
      .references(() => events.id, { onDelete: "cascade" }),
    guestToken: uuid("guest_token").notNull(),
    guestName: varchar("guest_name", { length: 60 }),
    originalKey: text("original_key").notNull(),
    displayKey: text("display_key"),
    thumbKey: text("thumb_key"),
    width: integer("width"),
    height: integer("height"),
    sizeBytes: integer("size_bytes"),
    status: photoStatusEnum("status").notNull().default("uploading"),
    processAttempts: smallint("process_attempts").notNull().default(0),
    uploadedAt: timestamp("uploaded_at", { withTimezone: true }).notNull().defaultNow(),
    approvedAt: timestamp("approved_at", { withTimezone: true }),
  },
  // Melayani feed slideshow dan antrean moderasi; jaga query keduanya memakai index ini.
  (t) => [index("idx_event_feed").on(t.eventId, t.status, t.approvedAt)],
);

/** raw_payload: data invoice Duitku saat order dibuat + callback terakhir (snap disimpan untuk data lama). */
export type PaymentRawPayload = {
  duitku?: { reference: string; paymentUrl: string };
  snap?: { token: string; redirectUrl: string };
  notification?: Record<string, unknown>;
};

export const payments = pgTable(
  "payments",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => ulid()),
    eventId: text("event_id")
      .notNull()
      .references(() => events.id),
    userId: text("user_id")
      .notNull()
      .references(() => users.id),
    plan: planEnum("plan").notNull(),
    amount: integer("amount").notNull(),
    provider: varchar("provider", { length: 20 }).notNull().default("midtrans"),
    /** order_id Midtrans. Kunci idempoten webhook. */
    providerRef: varchar("provider_ref", { length: 100 }).unique(),
    status: paymentStatusEnum("status").notNull().default("pending"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    paidAt: timestamp("paid_at", { withTimezone: true }),
    rawPayload: jsonb("raw_payload").$type<PaymentRawPayload>(),
  },
  // Riwayat pembayaran: WHERE user_id = ? ORDER BY created_at DESC
  (t) => [index("idx_payments_user").on(t.userId, t.createdAt)],
);

export type DemoModerationMeta = {
  engine: string;
  scores: Record<string, number>;
};

export const demoPosts = pgTable(
  "demo_posts",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => ulid()),
    guestToken: uuid("guest_token").notNull(),
    authorName: varchar("author_name", { length: 60 }).notNull(),
    caption: varchar("caption", { length: 280 }),
    displayKey: text("display_key").notNull(),
    thumbKey: text("thumb_key").notNull(),
    width: integer("width").notNull(),
    height: integer("height").notNull(),
    likesCount: integer("likes_count").notNull().default(0),
    moderation: jsonb("moderation").$type<DemoModerationMeta>().notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("idx_demo_posts_created").on(t.createdAt)],
);

export const demoLikes = pgTable(
  "demo_likes",
  {
    postId: text("post_id")
      .notNull()
      .references(() => demoPosts.id, { onDelete: "cascade" }),
    guestToken: uuid("guest_token").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.postId, t.guestToken] })],
);

export type Event = typeof events.$inferSelect;
export type NewEvent = typeof events.$inferInsert;
export type Photo = typeof photos.$inferSelect;
export type Payment = typeof payments.$inferSelect;
export type DemoPost = typeof demoPosts.$inferSelect;
