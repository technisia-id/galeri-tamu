// Aturan upload yang dipakai bersama oleh klien (kompresi) dan server (validasi).
// Jangan import modul server di sini: file ini ikut ke bundle browser.

export const UPLOAD_CONTENT_TYPES = ["image/webp", "image/jpeg"] as const;
export type UploadContentType = (typeof UPLOAD_CONTENT_TYPES)[number];

/** Sisi terpanjang hasil kompresi browser. */
export const MAX_UPLOAD_DIMENSION = 2560;
/** Target ukuran kompresi browser. */
export const TARGET_UPLOAD_MB = 1.5;
/**
 * Batas keras di server. Lebih longgar dari target karena browser-image-compression
 * kadang berhenti sedikit di atas target pada foto yang sangat detail.
 */
export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;

/** Sisi terpanjang banner acara hasil kompresi browser. */
export const COVER_MAX_DIMENSION = 1920;
/** Target ukuran kompresi banner acara di browser. */
export const COVER_TARGET_MB = 0.8;
/** Batas keras ukuran file banner acara di server. */
export const MAX_COVER_BYTES = 4 * 1024 * 1024;

/**
 * Key objek R2 milik banner satu event: events/{eventId}/cover/{coverId}.{webp|jpg}.
 * Dipakai saat simpan/hapus banner agar organizer tidak pernah menyentuh objek event lain.
 */
export function isCoverObjectKey(key: string, eventId: string): boolean {
  const match = /^events\/([^/]+)\/cover\/([0-9A-HJKMNP-TV-Z]{26})\.(webp|jpg)$/.exec(key);
  return match !== null && match[1] === eventId;
}

/**
 * Validasi ketat key objek media publik yang boleh dilayani oleh proxy `/api/r2/[...key]`:
 * - `events/{eventId:ULID}/{original|display|thumb|cover}/{id:ULID}.{webp|jpg}`
 * - `demo/{display|thumb}/{id:ULID}.webp`
 */
export function isPublicMediaKey(key: string): boolean {
  return (
    /^events\/[0-9A-HJKMNP-TV-Z]{26}\/(original|display|thumb|cover)\/[0-9A-HJKMNP-TV-Z]{26}\.(webp|jpg)$/.test(
      key,
    ) || /^demo\/(display|thumb)\/[0-9A-HJKMNP-TV-Z]{26}\.webp$/.test(key)
  );
}

export const GUEST_NAME_MAX = 60;
export const GUEST_TOKEN_COOKIE = "guest_token";

/** Respons POST /api/events/[slug]/uploads. */
export type UploadTicket = {
  photoId: string;
  uploadUrl: string;
  /** epoch ms; setelah ini klien minta URL baru (kirim photoId) agar kuota tidak terpakai dua kali. */
  expiresAt: number;
};

/** Bentuk error JSON semua endpoint tamu. */
export type ApiError = { error: string; message: string };
