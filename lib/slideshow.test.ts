import { describe, expect, it } from "vitest";
import {
  DEFAULT_SLIDESHOW_SETTINGS,
  encodeFeedCursor,
  normalizeSlideshowSettings,
  parseFeedCursor,
  SlideQueue,
} from "./slideshow";

const ID = "01JF0000000000000000000000";

function photo(id: string) {
  return { id };
}

/** Random deterministik (LCG) agar urutan acak bisa diuji. */
function seeded(seed = 42) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 2 ** 32;
    return s / 2 ** 32;
  };
}

function take(queue: SlideQueue<{ id: string }>, n: number): string[] {
  const out: string[] = [];
  for (let i = 0; i < n; i++) {
    const next = queue.next();
    if (next) out.push(next.item.id);
  }
  return out;
}

describe("feed cursor", () => {
  it("encode lalu parse kembali sama", () => {
    const cursor = { approvedAt: "2026-12-09T10:00:00.123456Z", id: ID };
    expect(parseFeedCursor(encodeFeedCursor(cursor))).toEqual(cursor);
  });

  it("menolak format lain", () => {
    expect(parseFeedCursor("")).toBeNull();
    expect(parseFeedCursor(ID)).toBeNull();
    expect(parseFeedCursor(`2026-12-09T10:00:00.123Z_${ID}`)).toBeNull(); // milidetik saja
    expect(parseFeedCursor(`2026-12-09T10:00:00.123456Z_${ID.toLowerCase()}`)).toBeNull();
    expect(parseFeedCursor(`2026-13-45T10:00:00.123456Z_${ID}`)).toBeNull();
    expect(parseFeedCursor(`2026-12-09T10:00:00.123456Z_${ID}'--`)).toBeNull();
  });
});

describe("normalizeSlideshowSettings", () => {
  it("memakai default untuk nilai kosong/rusak", () => {
    expect(normalizeSlideshowSettings(null)).toEqual(DEFAULT_SLIDESHOW_SETTINGS);
    expect(normalizeSlideshowSettings({ intervalSeconds: "6", showGuestName: "ya" })).toEqual(
      DEFAULT_SLIDESHOW_SETTINGS,
    );
    expect(normalizeSlideshowSettings({ intervalSeconds: 0 }).intervalSeconds).toBe(6);
    expect(normalizeSlideshowSettings({ intervalSeconds: 2.5 }).intervalSeconds).toBe(6);
  });

  it("mempertahankan nilai valid", () => {
    expect(normalizeSlideshowSettings({ intervalSeconds: 10, showGuestName: false, theme: "x" })).toEqual({
      intervalSeconds: 10,
      showGuestName: false,
      theme: "x",
    });
  });
});

describe("SlideQueue", () => {
  it("kosong mengembalikan null", () => {
    const queue = new SlideQueue();
    expect(queue.next()).toBeNull();
    expect(queue.peek(3)).toEqual([]);
  });

  it("satu putaran memutar semua foto lama tepat sekali", () => {
    const queue = new SlideQueue(seeded());
    const ids = ["a", "b", "c", "d", "e"];
    queue.add(ids.map(photo), false);
    expect(take(queue, 5).sort()).toEqual(ids);
  });

  it("tidak memutar foto yang sama dua kali berturut-turut", () => {
    const queue = new SlideQueue(seeded(7));
    queue.add(["a", "b", "c"].map(photo), false);
    const order = take(queue, 300);
    expect(order).toHaveLength(300);
    for (let i = 1; i < order.length; i++) expect(order[i]).not.toBe(order[i - 1]);
  });

  it("dua foto bergantian, satu foto diulang", () => {
    const two = new SlideQueue(seeded());
    two.add(["a", "b"].map(photo), false);
    const order = take(two, 6);
    expect(new Set(order.filter((_, i) => i % 2 === 0)).size).toBe(1);
    expect(order[0]).not.toBe(order[1]);

    const one = new SlideQueue(seeded());
    one.add([photo("a")], false);
    expect(take(one, 3)).toEqual(["a", "a", "a"]);
  });

  it("foto baru diputar lebih dulu, urut kedatangan", () => {
    const queue = new SlideQueue(seeded());
    queue.add(["o1", "o2", "o3"].map(photo), false);
    take(queue, 1);
    queue.peek(3); // foto lama sudah antre untuk preload
    queue.add(["n1", "n2"].map(photo), true);
    queue.add([photo("n3")], true);
    expect(take(queue, 3)).toEqual(["n1", "n2", "n3"]);
    expect(queue.next()?.fresh).toBe(false);
  });

  it("peek tidak mengambil foto dan sama dengan urutan next", () => {
    const queue = new SlideQueue(seeded());
    queue.add(["a", "b", "c", "d"].map(photo), false);
    const peeked = queue.peek(3).map((p) => p.id);
    expect(take(queue, 3)).toEqual(peeked);
  });

  it("foto yang dibuang tidak diputar lagi; duplikat diabaikan", () => {
    const queue = new SlideQueue(seeded());
    queue.add(["a", "b", "c"].map(photo), false);
    queue.peek(3);
    queue.remove(["b"]);
    queue.add([photo("a")], true); // sudah ada: bukan foto baru
    expect(queue.size).toBe(2);
    expect(take(queue, 20)).not.toContain("b");
  });

  it("putBack mengembalikan foto ke depan antrean", () => {
    const queue = new SlideQueue(seeded());
    queue.add(["a", "b", "c"].map(photo), false);
    const first = queue.next();
    if (!first) throw new Error("antrean kosong");
    queue.putBack(first.item, first.fresh);
    expect(queue.next()?.item.id).toBe(first.item.id);
  });

  it("skenario 3 HP upload bersamaan saat slideshow berjalan", () => {
    const queue = new SlideQueue(seeded(3));
    const old = Array.from({ length: 20 }, (_, i) => `old${i}`);
    queue.add(old.map(photo), false);
    take(queue, 4);

    // Tiap polling membawa campuran foto dari HP A, B, C (urut approved_at).
    const polls = [["A1", "B1"], ["C1", "A2", "B2"], [], ["C2", "A3"]];
    const shown: string[] = [];
    for (const batch of polls) {
      queue.add(batch.map(photo), true);
      shown.push(...take(queue, 1)); // satu foto tampil di antara dua polling
    }
    shown.push(...take(queue, 30));

    const fresh = polls.flat();
    const firstOld = shown.findIndex((id) => id.startsWith("old"));
    // Semua foto baru tampil sekali, urut kedatangan, sebelum kembali ke foto lama.
    expect(shown.slice(0, firstOld)).toEqual(fresh);
    // Setelahnya foto baru ikut masuk pool acak bersama foto lama.
    expect(queue.size).toBe(old.length + fresh.length);
    for (let i = 1; i < shown.length; i++) expect(shown[i]).not.toBe(shown[i - 1]);
  });
});
