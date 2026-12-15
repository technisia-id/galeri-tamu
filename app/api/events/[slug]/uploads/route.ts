import { NextResponse, type NextRequest } from "next/server";
import { ulid } from "ulid";
import { getPublicEventBySlug } from "@/lib/events";
import { clientIp, getOrCreateGuestToken } from "@/lib/guest";
import { getGuestPhoto, reservePhotoSlot } from "@/lib/photos";
import { PRESIGN_PUT_TTL_SECONDS, photoKey, presignPut } from "@/lib/r2";
import { GUEST_MESSAGES } from "@/lib/quota";
import { limitUpload } from "@/lib/ratelimit";
import { isValidSlug } from "@/lib/slug";
import type { UploadTicket } from "@/lib/upload-rules";
import { uploadRequestSchema } from "@/lib/validation";

// Presign upload satu foto untuk tamu (publik, tanpa login). File tidak lewat sini:
// respons berisi URL PUT langsung ke R2.

function error(status: number, code: string, message: string, headers?: HeadersInit) {
  return NextResponse.json({ error: code, message }, { status, headers });
}

export async function POST(request: NextRequest, ctx: RouteContext<"/api/events/[slug]/uploads">) {
  const { slug } = await ctx.params;
  if (!isValidSlug(slug)) return error(404, "not_found", "Acara tidak ditemukan.");

  const parsed = uploadRequestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return error(400, "invalid_request", parsed.error.issues[0]?.message ?? "Permintaan tidak valid.");
  }
  const input = parsed.data;

  const guestToken = await getOrCreateGuestToken();
  const limit = await limitUpload(guestToken, clientIp(request));
  if (!limit.ok) {
    return error(429, "rate_limited", "Terlalu banyak foto sekaligus. Tunggu sebentar.", {
      "Retry-After": String(limit.retryAfterSeconds),
    });
  }

  const event = await getPublicEventBySlug(slug);
  if (!event) return error(404, "not_found", "Acara tidak ditemukan.");

  const expiresAt = Date.now() + PRESIGN_PUT_TTL_SECONDS * 1000;

  // URL baru untuk foto yang sudah terdaftar (URL lama kedaluwarsa). Tidak memakai kuota lagi.
  if (input.photoId) {
    const photo = await getGuestPhoto(input.photoId, guestToken);
    if (!photo || photo.eventId !== event.id) return error(404, "not_found", "Foto tidak ditemukan.");
    if (photo.status !== "uploading") return error(409, "already_uploaded", "Foto sudah terkirim.");
    if (photo.originalKey !== photoKey(event.id, "original", photo.id, input.contentType)) {
      return error(400, "invalid_request", "Format foto berubah.");
    }
    const uploadUrl = await presignPut(photo.originalKey, input.contentType, input.size);
    return NextResponse.json({ photoId: photo.id, uploadUrl, expiresAt } satisfies UploadTicket);
  }

  const photoId = ulid();
  const originalKey = photoKey(event.id, "original", photoId, input.contentType);
  const decision = await reservePhotoSlot({
    eventId: event.id,
    photoId,
    guestToken,
    guestName: input.guestName,
    originalKey,
  });
  if (!decision.ok) {
    // Kuota dicek atomik di reservePhotoSlot (lib/photos.ts); pesan ramah untuk tamu.
    return error(403, decision.reason, GUEST_MESSAGES[decision.reason]);
  }

  const uploadUrl = await presignPut(originalKey, input.contentType, input.size);
  return NextResponse.json({ photoId, uploadUrl, expiresAt } satisfies UploadTicket);
}
