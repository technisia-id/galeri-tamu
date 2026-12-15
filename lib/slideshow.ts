// Aturan live slideshow yang dipakai bersama klien dan server: pengaturan, cursor feed,
// dan antrean putar. Jangan import modul server di sini: file ini ikut ke bundle browser.

/** Disimpan di kolom events.slideshow_settings (jsonb). */
export type SlideshowSettings = {
  intervalSeconds: number;
  theme: string;
  showGuestName: boolean;
};

export const SLIDESHOW_INTERVAL_OPTIONS = [4, 6, 8, 10] as const;

export const DEFAULT_SLIDESHOW_SETTINGS: SlideshowSettings = {
  intervalSeconds: 6,
  theme: "default",
  showGuestName: true,
};

/** Polling feed tiap 4 detik (bukan WebSocket: fungsi serverless tidak cocok untuk koneksi permanen). */
export const FEED_POLL_MS = 4_000;
/** Maks foto per respons feed. */
export const FEED_PAGE_SIZE = 50;
/** Maks id foto disembunyikan yang dikirim feed (agar segera hilang dari layar). */
export const FEED_HIDDEN_MAX = 200;
/** Jumlah foto berikutnya yang dimuat lebih dulu agar tidak ada layar kosong. */
export const PRELOAD_COUNT = 3;

const MIN_INTERVAL = 3;
const MAX_INTERVAL = 60;

/**
 * Isi jsonb bisa kosong/rusak (baris lama, edit manual): ambil field yang valid saja,
 * sisanya pakai default.
 */
export function normalizeSlideshowSettings(raw: unknown): SlideshowSettings {
  const value = typeof raw === "object" && raw !== null ? (raw as Record<string, unknown>) : {};
  const interval = value.intervalSeconds;
  return {
    intervalSeconds:
      typeof interval === "number" && Number.isInteger(interval) && interval >= MIN_INTERVAL && interval <= MAX_INTERVAL
        ? interval
        : DEFAULT_SLIDESHOW_SETTINGS.intervalSeconds,
    theme: typeof value.theme === "string" && value.theme ? value.theme : DEFAULT_SLIDESHOW_SETTINGS.theme,
    showGuestName:
      typeof value.showGuestName === "boolean" ? value.showGuestName : DEFAULT_SLIDESHOW_SETTINGS.showGuestName,
  };
}

/** Pengaturan yang dikirim ke layar slideshow (ikut tiap respons feed, jadi berlaku tanpa reload). */
export type LiveSettings = {
  intervalSeconds: number;
  showGuestName: boolean;
  watermark: boolean;
};

export type FeedPhoto = {
  id: string;
  url: string;
  guestName: string | null;
};

export type FeedResponse = {
  items: FeedPhoto[];
  /** Cursor untuk request berikutnya (tetap sama jika tidak ada foto baru). */
  cursor: string | null;
  /** true = masih ada foto setelah halaman ini; klien langsung meminta lagi. */
  hasMore: boolean;
  /** Foto yang disembunyikan organizer; dibuang dari antrean layar. */
  hiddenIds: string[];
  settings: LiveSettings;
};

// ---------- cursor feed ----------

/**
 * Cursor = `<approved_at ISO UTC dengan mikrodetik>_<id>`, mis.
 * `2026-12-09T10:00:00.123456Z_01JF...`. Teks waktu dibuat Postgres (to_char) dan
 * dibaca balik dengan ::timestamptz, jadi presisi mikrodetik tidak hilang lewat Date JS.
 * id memecah seri jika banyak foto disetujui di waktu yang sama (persetujuan massal).
 */
const FEED_CURSOR_PATTERN = /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{6}Z)_([0-9A-HJKMNP-TV-Z]{26})$/;

export type FeedCursor = { approvedAt: string; id: string };

export function encodeFeedCursor(cursor: FeedCursor): string {
  return `${cursor.approvedAt}_${cursor.id}`;
}

export function parseFeedCursor(value: string): FeedCursor | null {
  const match = FEED_CURSOR_PATTERN.exec(value);
  if (!match) return null;
  const [, approvedAt, id] = match;
  if (!approvedAt || !id || Number.isNaN(Date.parse(approvedAt))) return null;
  return { approvedAt, id };
}

// ---------- antrean putar ----------

type Entry<T> = { item: T; fresh: boolean };

/**
 * Urutan putar slideshow:
 * - foto baru (dari polling) diputar lebih dulu, urut kedatangan;
 * - setelah habis, foto lama diputar acak per "putaran" (semua foto muncul sekali
 *   sebelum ada yang terulang) dan tidak pernah sama dengan foto yang baru tampil.
 * `peek` melihat foto berikutnya tanpa mengambilnya (untuk preload).
 */
export class SlideQueue<T extends { id: string }> {
  private readonly pool = new Map<string, T>();
  private upcoming: Entry<T>[] = [];
  private bag: string[] = [];
  private lastId: string | null = null;

  constructor(private readonly random: () => number = Math.random) {}

  get size(): number {
    return this.pool.size;
  }

  /** Tambah foto; `fresh` = foto baru yang diprioritaskan. Foto yang sudah ada diabaikan. */
  add(items: readonly T[], fresh: boolean): void {
    for (const item of items) {
      if (this.pool.has(item.id)) continue;
      this.pool.set(item.id, item);
      if (!fresh) continue;
      // Sisipkan setelah foto baru lain yang sudah antre, di depan foto lama.
      const firstOld = this.upcoming.findIndex((e) => !e.fresh);
      const entry = { item, fresh: true };
      if (firstOld === -1) this.upcoming.push(entry);
      else this.upcoming.splice(firstOld, 0, entry);
    }
  }

  /** Buang foto (disembunyikan organizer / gagal dimuat). */
  remove(ids: Iterable<string>): void {
    const removed = new Set<string>();
    for (const id of ids) if (this.pool.delete(id)) removed.add(id);
    if (removed.size === 0) return;
    this.upcoming = this.upcoming.filter((e) => !removed.has(e.item.id));
  }

  /** Foto berikutnya tanpa mengambilnya. */
  peek(count: number): T[] {
    this.fill(count);
    return this.upcoming.slice(0, count).map((e) => e.item);
  }

  next(): { item: T; fresh: boolean } | null {
    this.fill(1);
    const entry = this.upcoming.shift();
    if (!entry) return null;
    this.lastId = entry.item.id;
    return entry;
  }

  /** Kembalikan foto ke depan antrean (mis. belum selesai dimuat). */
  putBack(item: T, fresh: boolean): void {
    if (!this.pool.has(item.id)) return;
    this.upcoming.unshift({ item, fresh });
  }

  private fill(count: number): void {
    // Batas langkah agar tidak berputar tanpa henti jika pool kecil.
    let guard = (this.pool.size + 1) * 3 + count;
    while (this.upcoming.length < count && guard-- > 0) {
      if (this.bag.length === 0) {
        if (this.pool.size === 0) return;
        this.bag = this.shuffle([...this.pool.keys()]);
      }
      const id = this.bag.pop();
      if (id === undefined || !this.pool.has(id)) continue;
      if (this.upcoming.some((e) => e.item.id === id)) continue;
      // Jangan putar foto yang sama dua kali berturut-turut (kecuali hanya ada satu foto):
      // pindahkan ke akhir putaran (atau putaran berikutnya jika putaran ini sudah habis).
      const previous = this.upcoming.at(-1)?.item.id ?? this.lastId;
      if (id === previous && this.pool.size > 1) {
        if (this.bag.length === 0) this.bag = this.shuffle([...this.pool.keys()].filter((k) => k !== id));
        this.bag.unshift(id);
        continue;
      }
      const item = this.pool.get(id);
      if (item) this.upcoming.push({ item, fresh: false });
    }
  }

  private shuffle(ids: string[]): string[] {
    for (let i = ids.length - 1; i > 0; i--) {
      const j = Math.floor(this.random() * (i + 1));
      const tmp = ids[i] as string;
      ids[i] = ids[j] as string;
      ids[j] = tmp;
    }
    return ids;
  }
}
