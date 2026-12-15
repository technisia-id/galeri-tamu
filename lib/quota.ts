// Aturan kuota foto per event (murni, tanpa DB, bisa dites dengan Vitest).
// Penulisan atomik ke DB ada di lib/photos.ts (reservePhotoSlot).

export type UploadGate = {
  uploadOpen: boolean;
  /** Jumlah foto event yang dihitung kuota (semua status kecuali `failed`). */
  photoCount: number;
  photoLimit: number;
};

export type UploadRejection = "upload_closed" | "quota_full";

export type UploadDecision = { ok: true; remaining: number } | { ok: false; reason: UploadRejection };

/** Upload ditolak jika upload ditutup, atau jumlah foto >= photo_limit. */
export function checkUploadAllowed(gate: UploadGate): UploadDecision {
  if (!gate.uploadOpen) return { ok: false, reason: "upload_closed" };
  if (gate.photoCount >= gate.photoLimit) return { ok: false, reason: "quota_full" };
  return { ok: true, remaining: gate.photoLimit - gate.photoCount };
}

export function remainingPhotos(gate: Pick<UploadGate, "photoCount" | "photoLimit">): number {
  return Math.max(0, gate.photoLimit - gate.photoCount);
}

/** Mulai sekian persen terpakai, dashboard memberi peringatan kuota hampir habis. */
export const QUOTA_WARNING_RATIO = 0.8;

export type QuotaLevel = "ok" | "warning" | "full";

export type QuotaSummary = {
  used: number;
  limit: number;
  remaining: number;
  /** 0..1 untuk bar progres. */
  ratio: number;
  level: QuotaLevel;
};

/** Ringkasan kuota untuk tampilan dashboard. */
export function summarizeQuota(gate: Pick<UploadGate, "photoCount" | "photoLimit">): QuotaSummary {
  const remaining = remainingPhotos(gate);
  const ratio = gate.photoLimit > 0 ? Math.min(1, gate.photoCount / gate.photoLimit) : 1;
  const level: QuotaLevel = remaining === 0 ? "full" : ratio >= QUOTA_WARNING_RATIO ? "warning" : "ok";
  return { used: gate.photoCount, limit: gate.photoLimit, remaining, ratio, level };
}

// Pesan untuk tamu (halaman /e/[slug] dan respons presign). Tamu tidak perlu tahu soal
// paket atau kuota; cukup tahu fotonya tidak bisa dikirim dan itu bukan salahnya.
export const GUEST_MESSAGES: Record<UploadRejection, string> = {
  quota_full:
    "Album foto acara ini sudah penuh, jadi foto baru belum bisa dikirim. Terima kasih sudah ikut berbagi momen! Foto yang sudah terkirim tetap aman.",
  upload_closed: "Upload foto untuk acara ini sudah ditutup. Terima kasih sudah ikut berbagi momen!",
};
