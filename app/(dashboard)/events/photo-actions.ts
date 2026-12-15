"use server";

import { refresh } from "next/cache";
import { eq, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { events } from "@/db/schema";
import { getOwnedEvent } from "@/lib/events";
import type { OrganizerPhoto, Page, StatusCounts } from "@/lib/gallery";
import { countPhotosByStatus, deletePhotoRow, listOrganizerPhotos, moderatePhotos } from "@/lib/photos";
import { publishDeletePhoto } from "@/lib/qstash";
import { requireUser } from "@/lib/session";
import { normalizeSlideshowSettings, type SlideshowSettings } from "@/lib/slideshow";
import {
  deletePhotoInputSchema,
  eventIdSchema,
  eventSettingsInputSchema,
  listPhotosInputSchema,
  moderatePhotosInputSchema,
  type EventSettingsInput,
} from "@/lib/validation";

// Mutasi album + moderasi organizer. Setiap action: validasi Zod, lalu cek kepemilikan
// event di server (getOwnedEvent memfilter owner_id) sebelum menyentuh foto.

export type ActionResult<T> = ({ ok: true } & T) | { ok: false; message: string };

const NOT_FOUND = { ok: false, message: "Event tidak ditemukan." } as const;
const INVALID = { ok: false, message: "Permintaan tidak valid." } as const;

async function ownedEventId(rawEventId: string): Promise<string | null> {
  const user = await requireUser();
  const event = await getOwnedEvent(user.id, rawEventId);
  return event?.id ?? null;
}

export async function loadPhotos(input: {
  eventId: string;
  tab: string;
  cursor: string | null;
}): Promise<ActionResult<{ page: Page<OrganizerPhoto>; counts: StatusCounts | null }>> {
  const parsed = listPhotosInputSchema.safeParse(input);
  if (!parsed.success) return INVALID;
  const eventId = await ownedEventId(parsed.data.eventId);
  if (!eventId) return NOT_FOUND;
  const { tab, cursor } = parsed.data;
  // Halaman pertama (tombol "Perbarui") sekalian mengirim jumlah per status.
  const [page, counts] = await Promise.all([
    listOrganizerPhotos(eventId, tab, cursor),
    cursor === null ? countPhotosByStatus(eventId) : null,
  ]);
  return { ok: true, page, counts };
}

export async function moderatePhotosAction(input: {
  eventId: string;
  action: "approve" | "hide";
  photoIds: string[];
}): Promise<ActionResult<{ changedIds: string[]; counts: StatusCounts }>> {
  const parsed = moderatePhotosInputSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? INVALID.message };
  const eventId = await ownedEventId(parsed.data.eventId);
  if (!eventId) return NOT_FOUND;

  const changedIds = await moderatePhotos(eventId, parsed.data.photoIds, parsed.data.action);
  return { ok: true, changedIds, counts: await countPhotosByStatus(eventId) };
}

export async function deletePhotoAction(input: {
  eventId: string;
  photoId: string;
}): Promise<ActionResult<{ counts: StatusCounts }>> {
  const parsed = deletePhotoInputSchema.safeParse(input);
  if (!parsed.success) return INVALID;
  const eventId = await ownedEventId(parsed.data.eventId);
  if (!eventId) return NOT_FOUND;

  const deleted = await deletePhotoRow(eventId, parsed.data.photoId);
  if (!deleted) return { ok: false, message: "Foto tidak ditemukan atau masih diproses." };

  // Baris sudah hilang (foto langsung lenyap dari album/slideshow); objek R2 dihapus job.
  // Jika publish gagal, objek tertinggal di R2 dan dibersihkan cron kedaluwarsa.
  try {
    await publishDeletePhoto({ eventId, photoId: parsed.data.photoId, keys: deleted.keys });
  } catch (error) {
    console.error("[delete-photo] gagal publish job hapus objek", { photoId: parsed.data.photoId, error });
  }
  return { ok: true, counts: await countPhotosByStatus(eventId) };
}

export type EventSettingsState = {
  moderationMode: "auto" | "manual";
  uploadOpen: boolean;
  albumEnabled: boolean;
  slideshowIntervalSeconds: number;
  slideshowShowGuestName: boolean;
};

export async function updateEventSettings(
  rawEventId: string,
  input: EventSettingsInput,
): Promise<ActionResult<{ settings: EventSettingsState }>> {
  const idResult = eventIdSchema.safeParse(rawEventId);
  const parsed = eventSettingsInputSchema.safeParse(input);
  if (!idResult.success || !parsed.success) return INVALID;
  const eventId = await ownedEventId(idResult.data);
  if (!eventId) return NOT_FOUND;

  const { slideshowIntervalSeconds, slideshowShowGuestName, ...columns } = parsed.data;
  // Pengaturan slideshow digabung ke jsonb (field lain seperti tema tetap).
  const slideshowPatch: Partial<SlideshowSettings> = {};
  if (slideshowIntervalSeconds !== undefined) slideshowPatch.intervalSeconds = slideshowIntervalSeconds;
  if (slideshowShowGuestName !== undefined) slideshowPatch.showGuestName = slideshowShowGuestName;

  const [row] = await getDb()
    .update(events)
    .set({
      ...columns,
      ...(Object.keys(slideshowPatch).length > 0 && {
        slideshowSettings: sql`${events.slideshowSettings} || ${JSON.stringify(slideshowPatch)}::jsonb`,
      }),
    })
    .where(eq(events.id, eventId))
    .returning({
      moderationMode: events.moderationMode,
      uploadOpen: events.uploadOpen,
      albumEnabled: events.albumEnabled,
      slideshowSettings: events.slideshowSettings,
    });
  if (!row) return NOT_FOUND;
  refresh();
  const { slideshowSettings, ...rest } = row;
  const slideshow = normalizeSlideshowSettings(slideshowSettings);
  return {
    ok: true,
    settings: {
      ...rest,
      slideshowIntervalSeconds: slideshow.intervalSeconds,
      slideshowShowGuestName: slideshow.showGuestName,
    },
  };
}
