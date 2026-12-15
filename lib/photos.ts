import "server-only";
import { and, asc, desc, eq, inArray, isNotNull, lt, ne, sql, type SQL } from "drizzle-orm";
import { getDb } from "@/db";
import { events, photos } from "@/db/schema";
import {
  GALLERY_PAGE_SIZE,
  MODERATED_STATUSES,
  TAB_STATUSES,
  type AlbumPhoto,
  type ModeratedStatus,
  type ModerationAction,
  type OrganizerPhoto,
  type OrganizerTab,
  type Page,
  type StatusCounts,
} from "./gallery";
import { checkUploadAllowed, remainingPhotos, type UploadDecision } from "./quota";
import { publicObjectUrl } from "./r2";
import {
  encodeFeedCursor,
  FEED_HIDDEN_MAX,
  FEED_PAGE_SIZE,
  type FeedCursor,
  type FeedPhoto,
} from "./slideshow";

/** Setelah sekian kali proses gambar gagal, foto ditandai `failed`. */
export const MAX_PROCESS_ATTEMPTS = 3;

// ---------- kuota + reservasi (presign) ----------

/** Foto `failed` tidak memakan kuota: tamu bisa menggantinya dengan foto lain. */
function countedPhotos(eventId: string) {
  return sql<number>`(select count(*)::int from ${photos} where ${photos.eventId} = ${eventId} and ${photos.status} <> 'failed')`;
}

export type ReservePhotoInput = {
  eventId: string;
  photoId: string;
  guestToken: string;
  guestName: string | undefined;
  originalKey: string;
};

/**
 * Membuat baris `photos` berstatus `uploading` hanya jika upload dibuka dan kuota
 * masih ada, dalam satu transaksi (db.batch neon-http):
 *   1. kunci baris event (FOR UPDATE) agar presign serentak untuk event yang sama antre,
 *   2. INSERT ... SELECT dengan syarat upload_open dan jumlah foto < photo_limit
 *      (statement baru = snapshot baru, jadi melihat insert dari transaksi sebelumnya),
 *   3. baca ulang status event untuk alasan penolakan / sisa kuota.
 * Tanpa kunci, dua tamu yang upload bersamaan di foto terakhir bisa sama-sama lolos.
 */
export async function reservePhotoSlot(input: ReservePhotoInput): Promise<UploadDecision> {
  const db = getDb();
  const [, inserted, gateRows] = await db.batch([
    db.select({ id: events.id }).from(events).where(eq(events.id, input.eventId)).for("update"),
    db
      .insert(photos)
      .select(
        db
          // Drizzle mewajibkan semua kolom tabel, urut sesuai definisi di db/schema.ts.
          .select({
            id: sql`${input.photoId}::text`.as("id"),
            eventId: sql`${events.id}`.as("event_id"),
            guestToken: sql`${input.guestToken}::uuid`.as("guest_token"),
            guestName: sql`${input.guestName ?? null}::varchar`.as("guest_name"),
            originalKey: sql`${input.originalKey}::text`.as("original_key"),
            displayKey: sql`null::text`.as("display_key"),
            thumbKey: sql`null::text`.as("thumb_key"),
            width: sql`null::integer`.as("width"),
            height: sql`null::integer`.as("height"),
            sizeBytes: sql`null::integer`.as("size_bytes"),
            status: sql`'uploading'::photo_status_t`.as("status"),
            processAttempts: sql`0::smallint`.as("process_attempts"),
            uploadedAt: sql`now()`.as("uploaded_at"),
            approvedAt: sql`null::timestamptz`.as("approved_at"),
          })
          .from(events)
          .where(
            and(
              eq(events.id, input.eventId),
              eq(events.uploadOpen, true),
              lt(countedPhotos(input.eventId), events.photoLimit),
            ),
          ),
      )
      .returning({ id: photos.id }),
    db
      .select({
        uploadOpen: events.uploadOpen,
        photoLimit: events.photoLimit,
        photoCount: countedPhotos(input.eventId),
      })
      .from(events)
      .where(eq(events.id, input.eventId)),
  ]);

  const gate = gateRows[0];
  if (!gate) return { ok: false, reason: "upload_closed" };
  if (inserted.length === 0) {
    const decision = checkUploadAllowed(gate);
    // Ditolak padahal aturan murni bilang boleh: hanya terjadi jika status berubah di antara
    // statement. Anggap kuota penuh agar klien tidak mengulang tanpa henti.
    return decision.ok ? { ok: false, reason: "quota_full" } : decision;
  }
  return { ok: true, remaining: remainingPhotos(gate) };
}

/** Jumlah foto yang dihitung kuota, untuk ditampilkan di halaman tamu. */
export async function countQuotaPhotos(eventId: string): Promise<number> {
  const [row] = await getDb()
    .select({ value: sql<number>`count(*)::int` })
    .from(photos)
    .where(and(eq(photos.eventId, eventId), ne(photos.status, "failed")));
  return row?.value ?? 0;
}

/** Jumlah foto kuota beberapa event sekaligus (daftar event dashboard), satu query. */
export async function countQuotaPhotosByEvent(eventIds: string[]): Promise<Map<string, number>> {
  if (eventIds.length === 0) return new Map();
  const rows = await getDb()
    .select({ eventId: photos.eventId, value: sql<number>`count(*)::int` })
    .from(photos)
    .where(and(inArray(photos.eventId, eventIds), ne(photos.status, "failed")))
    .groupBy(photos.eventId);
  return new Map(rows.map((r) => [r.eventId, r.value]));
}

// ---------- akses tamu (selalu difilter guest_token) ----------

export async function getGuestPhoto(photoId: string, guestToken: string) {
  const [row] = await getDb()
    .select({
      id: photos.id,
      eventId: photos.eventId,
      originalKey: photos.originalKey,
      status: photos.status,
    })
    .from(photos)
    .where(and(eq(photos.id, photoId), eq(photos.guestToken, guestToken)))
    .limit(1);
  return row ?? null;
}

/** uploading -> processing. Mengembalikan false jika status sudah bukan `uploading`. */
export async function markPhotoProcessing(photoId: string, sizeBytes: number): Promise<boolean> {
  const rows = await getDb()
    .update(photos)
    .set({ status: "processing", sizeBytes, uploadedAt: sql`now()` })
    .where(and(eq(photos.id, photoId), eq(photos.status, "uploading")))
    .returning({ id: photos.id });
  return rows.length > 0;
}

// ---------- job proses gambar ----------

export async function getPhotoForProcessing(photoId: string) {
  const [row] = await getDb()
    .select({
      id: photos.id,
      eventId: photos.eventId,
      originalKey: photos.originalKey,
      status: photos.status,
      moderationMode: events.moderationMode,
    })
    .from(photos)
    .innerJoin(events, eq(events.id, photos.eventId))
    .where(eq(photos.id, photoId))
    .limit(1);
  return row ?? null;
}

export type ProcessedPhoto = {
  displayKey: string;
  thumbKey: string;
  width: number;
  height: number;
  sizeBytes: number;
};

/**
 * processing -> approved (moderasi auto) atau pending (manual). Bersyarat status
 * `processing` agar pengiriman ganda dari QStash tidak menimpa hasil moderasi.
 */
export async function finishPhotoProcessing(
  photoId: string,
  result: ProcessedPhoto,
  moderationMode: "auto" | "manual",
): Promise<boolean> {
  const approved = moderationMode === "auto";
  const rows = await getDb()
    .update(photos)
    .set({
      ...result,
      status: approved ? "approved" : "pending",
      approvedAt: approved ? sql`now()` : null,
    })
    .where(and(eq(photos.id, photoId), eq(photos.status, "processing")))
    .returning({ id: photos.id });
  return rows.length > 0;
}

/**
 * Catat satu kegagalan proses. Jika batas tercapai (atau `forceFail`, mis. file bukan
 * gambar), status menjadi `failed`. Null jika foto sudah tidak `processing`.
 */
export async function recordProcessFailure(
  photoId: string,
  forceFail: boolean,
): Promise<{ attempts: number; failed: boolean } | null> {
  const nextAttempts = sql`${photos.processAttempts} + 1`;
  const [row] = await getDb()
    .update(photos)
    .set({
      processAttempts: nextAttempts,
      status: forceFail
        ? "failed"
        : sql`case when ${nextAttempts} >= ${MAX_PROCESS_ATTEMPTS} then 'failed'::photo_status_t else ${photos.status} end`,
    })
    .where(and(eq(photos.id, photoId), eq(photos.status, "processing")))
    .returning({ attempts: photos.processAttempts, status: photos.status });
  return row ? { attempts: row.attempts, failed: row.status === "failed" } : null;
}

// ---------- album organizer + moderasi ----------
// Pemanggil WAJIB sudah memastikan event milik organizer (getOwnedEvent). Semua query
// di bawah tetap difilter event_id agar foto event lain tidak pernah tersentuh.

function isModeratedStatus(status: string): status is ModeratedStatus {
  return (MODERATED_STATUSES as readonly string[]).includes(status);
}

/**
 * Satu halaman foto (id DESC, cursor = id terakhir). Filter (event_id, status) memakai
 * prefix idx_event_feed; ambil satu baris ekstra untuk tahu ada halaman berikutnya.
 */
async function pagePhotos(where: SQL | undefined, cursor: string | null) {
  const rows = await getDb()
    .select({
      id: photos.id,
      status: photos.status,
      thumbKey: photos.thumbKey,
      displayKey: photos.displayKey,
      originalKey: photos.originalKey,
      guestName: photos.guestName,
      uploadedAt: photos.uploadedAt,
    })
    .from(photos)
    .where(cursor ? and(where, lt(photos.id, cursor)) : where)
    .orderBy(desc(photos.id))
    .limit(GALLERY_PAGE_SIZE + 1);
  const hasMore = rows.length > GALLERY_PAGE_SIZE;
  const items = hasMore ? rows.slice(0, GALLERY_PAGE_SIZE) : rows;
  return { items, nextCursor: hasMore ? (items.at(-1)?.id ?? null) : null };
}

export async function listOrganizerPhotos(
  eventId: string,
  tab: OrganizerTab,
  cursor: string | null,
): Promise<Page<OrganizerPhoto>> {
  const page = await pagePhotos(
    and(eq(photos.eventId, eventId), inArray(photos.status, [...TAB_STATUSES[tab]])),
    cursor,
  );
  const items: OrganizerPhoto[] = [];
  for (const row of page.items) {
    if (!isModeratedStatus(row.status)) continue;
    items.push({
      id: row.id,
      status: row.status,
      thumbUrl: row.thumbKey ? publicObjectUrl(row.thumbKey) : null,
      displayUrl: row.displayKey ? publicObjectUrl(row.displayKey) : null,
      guestName: row.guestName,
      uploadedAt: row.uploadedAt.toISOString(),
    });
  }
  return { items, nextCursor: page.nextCursor };
}

export async function countPhotosByStatus(eventId: string): Promise<StatusCounts> {
  const rows = await getDb()
    .select({ status: photos.status, value: sql<number>`count(*)::int` })
    .from(photos)
    .where(and(eq(photos.eventId, eventId), inArray(photos.status, [...MODERATED_STATUSES])))
    .groupBy(photos.status);
  const counts: StatusCounts = { pending: 0, approved: 0, hidden: 0 };
  for (const row of rows) {
    if (isModeratedStatus(row.status)) counts[row.status] = row.value;
  }
  return counts;
}

/** Status asal yang boleh untuk tiap aksi; foto yang masih diproses tidak bisa dimoderasi. */
const MODERATION_FROM: Record<ModerationAction, ModeratedStatus[]> = {
  approve: ["pending", "hidden"],
  hide: ["pending", "approved"],
};

/**
 * Setujui / sembunyikan banyak foto sekaligus. approved_at memakai nilai lama jika ada:
 * foto yang disembunyikan lalu disetujui lagi tidak dianggap "foto baru" oleh slideshow.
 * Mengembalikan id yang benar-benar berubah.
 */
export async function moderatePhotos(
  eventId: string,
  photoIds: string[],
  action: ModerationAction,
): Promise<string[]> {
  const rows = await getDb()
    .update(photos)
    .set(
      action === "approve"
        ? { status: "approved", approvedAt: sql`coalesce(${photos.approvedAt}, now())` }
        : { status: "hidden" },
    )
    .where(
      and(
        eq(photos.eventId, eventId),
        inArray(photos.id, photoIds),
        inArray(photos.status, MODERATION_FROM[action]),
      ),
    )
    .returning({ id: photos.id });
  return rows.map((r) => r.id);
}

/**
 * Hapus baris foto dan kembalikan key objek R2-nya (dihapus lewat job QStash).
 * Foto `uploading`/`processing` tidak bisa dihapus: job proses gambar bisa menulis
 * display/thumb setelahnya dan meninggalkan objek yatim.
 */
export async function deletePhotoRow(
  eventId: string,
  photoId: string,
): Promise<{ keys: string[] } | null> {
  const [row] = await getDb()
    .delete(photos)
    .where(
      and(
        eq(photos.eventId, eventId),
        eq(photos.id, photoId),
        inArray(photos.status, [...MODERATED_STATUSES, "failed"]),
      ),
    )
    .returning({ originalKey: photos.originalKey, displayKey: photos.displayKey, thumbKey: photos.thumbKey });
  if (!row) return null;
  const keys = [row.originalKey, row.displayKey, row.thumbKey].filter((k): k is string => k !== null);
  return { keys };
}

// ---------- album publik tamu (hanya approved) ----------

export async function countApprovedPhotos(eventId: string): Promise<number> {
  const [row] = await getDb()
    .select({ value: sql<number>`count(*)::int` })
    .from(photos)
    .where(and(eq(photos.eventId, eventId), eq(photos.status, "approved")));
  return row?.value ?? 0;
}

export async function listAlbumPhotos(
  eventId: string,
  eventSlug: string,
  cursor: string | null,
): Promise<Page<AlbumPhoto>> {
  const page = await pagePhotos(and(eq(photos.eventId, eventId), eq(photos.status, "approved")), cursor);
  return {
    items: page.items.map((row) => {
      const ext = row.originalKey.slice(row.originalKey.lastIndexOf(".") + 1);
      return {
        id: row.id,
        thumbUrl: row.thumbKey ? publicObjectUrl(row.thumbKey) : null,
        displayUrl: row.displayKey ? publicObjectUrl(row.displayKey) : null,
        // Original = hasil kompresi browser (maks 2560px), kualitas terbaik yang disimpan.
        downloadUrl: publicObjectUrl(row.originalKey),
        downloadName: `${eventSlug}-${row.id.toLowerCase()}.${ext}`,
        guestName: row.guestName,
      };
    }),
    nextCursor: page.nextCursor,
  };
}

// ---------- feed live slideshow (publik, hanya approved) ----------

const FEED_SETTLE = "1 second";

export type FeedPage = {
  items: FeedPhoto[];
  /** Cursor foto terakhir di halaman ini; null jika halaman kosong. */
  lastCursor: string | null;
  hasMore: boolean;
  hiddenIds: string[];
};

/**
 * Foto approved setelah cursor, urut (approved_at, id) naik. Keyset
 * `(approved_at, id) > (cursor)` di atas filter (event_id, status) = range scan idx_event_feed.
 * Satu round trip (db.batch): halaman feed + id foto yang disembunyikan (dibuang dari layar).
 */
export async function listFeedPhotos(eventId: string, after: FeedCursor | null): Promise<FeedPage> {
  const db = getDb();
  const base = and(
    eq(photos.eventId, eventId),
    eq(photos.status, "approved"),
    isNotNull(photos.approvedAt),
    // Jeda pengendapan: approved_at = now() saat transaksi MULAI, jadi foto bertanggal lebih awal
    // bisa baru ter-commit setelah foto yang lebih baru terbaca. Tanpa jeda, cursor bisa sudah
    // melewatinya dan foto itu tidak pernah muncul di layar.
    lt(photos.approvedAt, sql`now() - ${FEED_SETTLE}::interval`),
  );
  const [rows, hiddenRows] = await db.batch([
    db
      .select({
        id: photos.id,
        displayKey: photos.displayKey,
        guestName: photos.guestName,
        // Teks mikrodetik dari Postgres (bukan Date JS yang hanya milidetik) untuk cursor.
        approvedAt: sql<string>`to_char(${photos.approvedAt} at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`,
      })
      .from(photos)
      .where(
        after
          ? and(base, sql`(${photos.approvedAt}, ${photos.id}) > (${after.approvedAt}::timestamptz, ${after.id})`)
          : base,
      )
      .orderBy(asc(photos.approvedAt), asc(photos.id))
      .limit(FEED_PAGE_SIZE + 1),
    db
      .select({ id: photos.id })
      .from(photos)
      .where(and(eq(photos.eventId, eventId), eq(photos.status, "hidden")))
      .orderBy(desc(photos.id))
      .limit(FEED_HIDDEN_MAX),
  ]);

  const hasMore = rows.length > FEED_PAGE_SIZE;
  const page = hasMore ? rows.slice(0, FEED_PAGE_SIZE) : rows;
  const last = page.at(-1);
  const items: FeedPhoto[] = [];
  for (const row of page) {
    const url = row.displayKey ? publicObjectUrl(row.displayKey) : null;
    if (url) items.push({ id: row.id, url, guestName: row.guestName });
  }
  return {
    items,
    // Cursor maju walau foto terakhir tidak punya URL, supaya tidak diminta ulang terus.
    lastCursor: last ? encodeFeedCursor({ approvedAt: last.approvedAt, id: last.id }) : null,
    hasMore,
    hiddenIds: hiddenRows.map((r) => r.id),
  };
}
