import "server-only";
import { and, desc, eq, like, or } from "drizzle-orm";
import { getDb } from "@/db";
import { events, type Event } from "@/db/schema";

// Semua query event organizer wajib difilter owner_id di sini (cek kepemilikan).

export async function listEventsForOwner(ownerId: string): Promise<Event[]> {
  return getDb()
    .select()
    .from(events)
    .where(eq(events.ownerId, ownerId))
    .orderBy(desc(events.createdAt));
}

export async function getOwnedEvent(ownerId: string, eventId: string): Promise<Event | null> {
  const [row] = await getDb()
    .select()
    .from(events)
    .where(and(eq(events.id, eventId), eq(events.ownerId, ownerId)))
    .limit(1);
  return row ?? null;
}

/** Slug yang sudah dipakai dan berawalan `base` (untuk memilih akhiran -2, -3, ...). */
export async function findSlugsLike(base: string): Promise<Set<string>> {
  const rows = await getDb()
    .select({ slug: events.slug })
    .from(events)
    .where(or(eq(events.slug, base), like(events.slug, `${base}-%`)));
  return new Set(rows.map((r) => r.slug));
}

export async function isSlugTaken(slug: string, exceptEventId?: string): Promise<boolean> {
  const [row] = await getDb()
    .select({ id: events.id })
    .from(events)
    .where(eq(events.slug, slug))
    .limit(1);
  return row !== undefined && row.id !== exceptEventId;
}

/** Untuk halaman publik /e/[slug]: hanya kolom yang aman ditampilkan. */
export async function getPublicEventBySlug(slug: string) {
  const [row] = await getDb()
    .select({
      id: events.id,
      name: events.name,
      eventDate: events.eventDate,
      coverKey: events.coverKey,
      uploadOpen: events.uploadOpen,
      photoLimit: events.photoLimit,
      moderationMode: events.moderationMode,
      albumEnabled: events.albumEnabled,
      plan: events.plan,
      slideshowSettings: events.slideshowSettings,
    })
    .from(events)
    .where(eq(events.slug, slug))
    .limit(1);
  return row ?? null;
}
