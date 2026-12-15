// Aturan galeri foto yang dipakai bersama klien dan server (tab, cursor, tipe item).
// Jangan import modul server di sini: file ini ikut ke bundle browser.

/** Jumlah foto per halaman infinite scroll. */
export const GALLERY_PAGE_SIZE = 48;
/** Batas foto per aksi massal. */
export const BULK_ACTION_MAX = 200;

export const ORGANIZER_TABS = ["all", "pending", "hidden"] as const;
export type OrganizerTab = (typeof ORGANIZER_TABS)[number];

/** Status yang punya thumbnail dan dikelola organizer. */
export const MODERATED_STATUSES = ["pending", "approved", "hidden"] as const;
export type ModeratedStatus = (typeof MODERATED_STATUSES)[number];

export const TAB_STATUSES: Record<OrganizerTab, readonly ModeratedStatus[]> = {
  all: MODERATED_STATUSES,
  pending: ["pending"],
  hidden: ["hidden"],
};

export const TAB_LABELS: Record<OrganizerTab, string> = {
  all: "Semua",
  pending: "Menunggu",
  hidden: "Disembunyikan",
};

export type StatusCounts = Record<ModeratedStatus, number>;

export type ModerationAction = "approve" | "hide";

export const STATUS_LABELS: Record<ModeratedStatus, string> = {
  pending: "Menunggu",
  approved: "Tampil",
  hidden: "Disembunyikan",
};

export function isOrganizerTab(value: unknown): value is OrganizerTab {
  return typeof value === "string" && (ORGANIZER_TABS as readonly string[]).includes(value);
}

/** Foto di grid organizer. URL null jika R2_PUBLIC_URL belum di-set. */
export type OrganizerPhoto = {
  id: string;
  status: ModeratedStatus;
  thumbUrl: string | null;
  displayUrl: string | null;
  guestName: string | null;
  uploadedAt: string;
};

/** Foto di album publik (hanya approved). */
export type AlbumPhoto = {
  id: string;
  thumbUrl: string | null;
  displayUrl: string | null;
  downloadUrl: string | null;
  downloadName: string;
  guestName: string | null;
};

export type Page<T> = { items: T[]; nextCursor: string | null };

const ULID_PATTERN = /^[0-9A-HJKMNP-TV-Z]{26}$/;

/**
 * Semua daftar foto diurutkan id DESC (ULID = waktu upload) dengan cursor = id terakhir.
 * Tidak memakai approved_at sebagai cursor: presisinya mikrodetik (Date JS hanya milidetik)
 * dan persetujuan massal memberi nilai yang sama ke banyak baris.
 */
export function isPhotoCursor(value: string): boolean {
  return ULID_PATTERN.test(value);
}

/**
 * Key objek R2 milik satu foto: events/{eventId}/{original|display|thumb}/{photoId}.{webp|jpg}.
 * Dipakai job hapus objek agar tidak pernah menghapus key di luar foto itu.
 */
export function isPhotoObjectKey(key: string, eventId: string, photoId: string): boolean {
  const match = /^events\/([^/]+)\/(original|display|thumb)\/([^/]+)\.(webp|jpg)$/.exec(key);
  return match !== null && match[1] === eventId && match[3] === photoId;
}
