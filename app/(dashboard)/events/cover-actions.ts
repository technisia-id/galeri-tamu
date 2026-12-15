"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { ulid } from "ulid";
import { getDb } from "@/db";
import { events } from "@/db/schema";
import { getOwnedEvent } from "@/lib/events";
import {
  coverKey as buildCoverKey,
  deleteObject,
  headObjectSize,
  isR2Configured,
  presignPut,
  publicObjectUrl,
} from "@/lib/r2";
import { requireUser } from "@/lib/session";
import { isCoverObjectKey, MAX_COVER_BYTES, type UploadContentType } from "@/lib/upload-rules";
import { presignCoverInputSchema, removeCoverInputSchema, saveCoverInputSchema } from "@/lib/validation";

// Mutasi banner acara oleh organizer. File gambar TIDAK pernah lewat server Next.js:
// klien meminta presigned PUT URL, mengunggah langsung ke R2, lalu memanggil saveEventCover.

export type CoverActionResult<T = undefined> =
  | (T extends undefined ? { ok: true } : { ok: true } & T)
  | { ok: false; message: string };

const NOT_FOUND = { ok: false, message: "Event tidak ditemukan." } as const;
const INVALID = { ok: false, message: "Permintaan tidak valid." } as const;

function revalidateEventViews(eventId: string, slug: string) {
  revalidatePath("/events");
  revalidatePath(`/events/${eventId}`);
  revalidatePath(`/events/${eventId}/edit`);
  revalidatePath(`/e/${slug}`, "layout");
}

export async function presignCoverUpload(input: {
  eventId: string;
  contentType: UploadContentType;
  size: number;
}): Promise<CoverActionResult<{ coverKey: string; uploadUrl: string }>> {
  const parsed = presignCoverInputSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message ?? INVALID.message };
  }

  const user = await requireUser();
  const event = await getOwnedEvent(user.id, parsed.data.eventId);
  if (!event) return NOT_FOUND;

  if (!isR2Configured()) {
    return { ok: false, message: "Penyimpanan foto belum dikonfigurasi di server ini." };
  }

  const key = buildCoverKey(event.id, ulid(), parsed.data.contentType);
  try {
    const uploadUrl = await presignPut(key, parsed.data.contentType, parsed.data.size);
    return { ok: true, coverKey: key, uploadUrl };
  } catch (error) {
    console.error("[cover-presign] gagal membuat URL upload", { eventId: event.id, error });
    return { ok: false, message: "Gagal menyiapkan upload banner. Coba lagi." };
  }
}

export async function saveEventCover(input: {
  eventId: string;
  coverKey: string;
}): Promise<CoverActionResult<{ coverUrl: string | null }>> {
  const parsed = saveCoverInputSchema.safeParse(input);
  if (!parsed.success) return INVALID;

  const { eventId, coverKey } = parsed.data;
  if (!isCoverObjectKey(coverKey, eventId)) return INVALID;

  const user = await requireUser();
  const event = await getOwnedEvent(user.id, eventId);
  if (!event) return NOT_FOUND;

  let size: number | null;
  try {
    size = await headObjectSize(coverKey);
  } catch (error) {
    console.error("[cover-save] gagal memeriksa objek R2", { eventId, coverKey, error });
    return { ok: false, message: "Gagal memverifikasi file banner. Coba lagi." };
  }
  if (size === null || size <= 0 || size > MAX_COVER_BYTES) {
    return { ok: false, message: "File banner belum diterima di penyimpanan. Coba unggah ulang." };
  }

  await getDb().update(events).set({ coverKey }).where(eq(events.id, event.id));

  // Hapus banner lama jika ada dan berbeda (idempoten; gagal tidak membatalkan simpan).
  if (event.coverKey && event.coverKey !== coverKey && isCoverObjectKey(event.coverKey, event.id)) {
    try {
      await deleteObject(event.coverKey);
    } catch (error) {
      console.error("[cover-save] gagal menghapus banner lama", { eventId, oldKey: event.coverKey, error });
    }
  }

  revalidateEventViews(event.id, event.slug);
  return { ok: true, coverUrl: publicObjectUrl(coverKey) };
}

export async function removeEventCover(input: { eventId: string }): Promise<CoverActionResult> {
  const parsed = removeCoverInputSchema.safeParse(input);
  if (!parsed.success) return INVALID;

  const user = await requireUser();
  const event = await getOwnedEvent(user.id, parsed.data.eventId);
  if (!event) return NOT_FOUND;

  if (!event.coverKey) return { ok: true };

  await getDb().update(events).set({ coverKey: null }).where(eq(events.id, event.id));

  if (isCoverObjectKey(event.coverKey, event.id)) {
    try {
      await deleteObject(event.coverKey);
    } catch (error) {
      console.error("[cover-remove] gagal menghapus banner", { eventId: event.id, oldKey: event.coverKey, error });
    }
  }

  revalidateEventViews(event.id, event.slug);
  return { ok: true };
}
