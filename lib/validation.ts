import { z } from "zod";
import { BULK_ACTION_MAX, ORGANIZER_TABS } from "./gallery";
import { parseFeedCursor, SLIDESHOW_INTERVAL_OPTIONS, type FeedCursor } from "./slideshow";
import { SLUG_MAX, SLUG_MIN, SLUG_PATTERN } from "./slug";
import { GUEST_NAME_MAX, MAX_COVER_BYTES, MAX_UPLOAD_BYTES, UPLOAD_CONTENT_TYPES } from "./upload-rules";

export const slugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(SLUG_MIN, `Slug minimal ${SLUG_MIN} karakter`)
  .max(SLUG_MAX, `Slug maksimal ${SLUG_MAX} karakter`)
  .regex(SLUG_PATTERN, "Slug hanya boleh huruf kecil, angka, dan tanda hubung");

export const eventInputSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(3, "Nama acara minimal 3 karakter")
      .max(120, "Nama acara maksimal 120 karakter"),
    eventDate: z.iso.date("Tanggal acara tidak valid"),
    slug: z.string().trim().toLowerCase().default(""),
    /**
     * false = slug otomatis: server membuatnya ulang dari nama dan memberi akhiran agar unik.
     * true  = slug diketik organizer: divalidasi dan ditolak jika sudah dipakai.
     */
    slugTouched: z.preprocess((v) => v === "true", z.boolean()),
  })
  .superRefine((value, ctx) => {
    if (!value.slugTouched) return;
    const result = slugSchema.safeParse(value.slug);
    if (!result.success) {
      ctx.addIssue({ code: "custom", path: ["slug"], message: result.error.issues[0]?.message });
    }
  });

export type EventInput = z.infer<typeof eventInputSchema>;

const ULID_PATTERN = /^[0-9A-HJKMNP-TV-Z]{26}$/;

/** ULID (Crockford base32, 26 karakter). */
export const eventIdSchema = z.string().regex(ULID_PATTERN, "ID event tidak valid");
export const photoIdSchema = z.string().regex(ULID_PATTERN, "ID foto tidak valid");

/**
 * Body POST /api/events/[slug]/uploads. Satu request = satu foto.
 * `photoId` diisi saat klien meminta URL baru untuk foto yang sudah terdaftar
 * (URL lama kedaluwarsa setelah sinyal putus lama), supaya kuota tidak terpakai dua kali.
 */
export const uploadRequestSchema = z.object({
  contentType: z.enum(UPLOAD_CONTENT_TYPES, "Format foto harus webp atau jpeg"),
  size: z.int("Ukuran foto tidak valid").min(1, "Foto kosong").max(MAX_UPLOAD_BYTES, "Foto terlalu besar"),
  guestName: z
    .string()
    .trim()
    .max(GUEST_NAME_MAX)
    .optional()
    .transform((v) => (v ? v : undefined)),
  photoId: photoIdSchema.optional(),
});

export type UploadRequest = z.infer<typeof uploadRequestSchema>;

/** Body pesan QStash ke /api/jobs/process-image. */
export const processImageJobSchema = z.object({ photoId: photoIdSchema });

/** Body pesan QStash ke /api/jobs/delete-photo. Key dicek lagi dengan isPhotoObjectKey. */
export const deletePhotoJobSchema = z.object({
  eventId: eventIdSchema,
  photoId: photoIdSchema,
  keys: z.array(z.string().max(200)).min(1).max(3),
});

// ---------- album & moderasi organizer ----------

export const organizerTabSchema = z.enum(ORGANIZER_TABS);

/** Query halaman berikutnya: cursor = id foto terakhir di halaman sebelumnya. */
export const photoCursorSchema = photoIdSchema.nullable();

export const listPhotosInputSchema = z.object({
  eventId: eventIdSchema,
  tab: organizerTabSchema,
  cursor: photoCursorSchema,
});

export const moderatePhotosInputSchema = z.object({
  eventId: eventIdSchema,
  action: z.enum(["approve", "hide"]),
  photoIds: z
    .array(photoIdSchema)
    .min(1, "Pilih minimal satu foto")
    .max(BULK_ACTION_MAX, `Maksimal ${BULK_ACTION_MAX} foto sekali proses`),
});

export const deletePhotoInputSchema = z.object({
  eventId: eventIdSchema,
  photoId: photoIdSchema,
});

// ---------- banner / cover event ----------

export const presignCoverInputSchema = z.object({
  eventId: eventIdSchema,
  contentType: z.enum(UPLOAD_CONTENT_TYPES, "Format banner harus webp atau jpeg"),
  size: z
    .int("Ukuran banner tidak valid")
    .min(1, "File banner kosong")
    .max(MAX_COVER_BYTES, "Ukuran banner terlalu besar (maks 4 MB)"),
});

export const saveCoverInputSchema = z.object({
  eventId: eventIdSchema,
  coverKey: z.string().min(1, "Key banner tidak valid").max(200, "Key banner tidak valid"),
});

export const removeCoverInputSchema = z.object({
  eventId: eventIdSchema,
});

/** Pengaturan event; kirim hanya field yang berubah. */
export const eventSettingsInputSchema = z
  .object({
    moderationMode: z.enum(["auto", "manual"]).optional(),
    uploadOpen: z.boolean().optional(),
    albumEnabled: z.boolean().optional(),
    slideshowIntervalSeconds: z
      .number()
      .refine((v) => (SLIDESHOW_INTERVAL_OPTIONS as readonly number[]).includes(v), "Durasi tidak valid")
      .optional(),
    slideshowShowGuestName: z.boolean().optional(),
  })
  .refine((v) => Object.values(v).some((x) => x !== undefined), "Tidak ada pengaturan yang diubah");

export type EventSettingsInput = z.infer<typeof eventSettingsInputSchema>;

// ---------- paket & pembayaran ----------

/** Paket berbayar yang bisa dibeli (gratis tidak lewat pembayaran). */
export const startPaymentInputSchema = z.object({
  eventId: eventIdSchema,
  plan: z.enum(["basic", "premium"], "Paket tidak valid"),
});

/** order_id Midtrans = id pembayaran (ULID). */
export const paymentIdSchema = z.string().regex(ULID_PATTERN, "ID pembayaran tidak valid");

// ---------- live slideshow ----------

/** Query `after` feed slideshow: null = dari awal. */
export const feedCursorSchema = z
  .string()
  .max(80)
  .nullable()
  .transform((value, ctx): FeedCursor | null => {
    if (value === null || value === "") return null;
    const cursor = parseFeedCursor(value);
    if (!cursor) {
      ctx.addIssue({ code: "custom", message: "Cursor tidak valid" });
      return z.NEVER;
    }
    return cursor;
  });
