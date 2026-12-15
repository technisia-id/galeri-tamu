import { describe, expect, it } from "vitest";
import { isValidSlug, pickUniqueSlug, SLUG_MAX, slugBaseFromName, slugify } from "./slug";
import { eventInputSchema } from "./validation";

describe("slugify", () => {
  it("mengubah nama acara jadi slug", () => {
    expect(slugify("Pernikahan Andi & Siti 2026")).toBe("pernikahan-andi-siti-2026");
    expect(slugify("  Wisuda   UGM!! ")).toBe("wisuda-ugm");
    expect(slugify("Café Réunion")).toBe("cafe-reunion");
  });

  it("dipotong maksimal 60 karakter tanpa tanda hubung di ujung", () => {
    const slug = slugify("a".repeat(59) + " bcd");
    expect(slug.length).toBeLessThanOrEqual(SLUG_MAX);
    expect(slug.endsWith("-")).toBe(false);
  });
});

describe("slugBaseFromName", () => {
  it("memberi awalan untuk nama pendek atau non-latin", () => {
    expect(slugBaseFromName("AB")).toBe("acara-ab");
    expect(slugBaseFromName("🎉🎉")).toBe("acara");
  });
});

describe("pickUniqueSlug", () => {
  it("memakai slug dasar jika belum dipakai", () => {
    expect(pickUniqueSlug("nikahan", new Set())).toBe("nikahan");
  });

  it("menambah akhiran berurutan jika sudah dipakai", () => {
    expect(pickUniqueSlug("nikahan", new Set(["nikahan", "nikahan-2"]))).toBe("nikahan-3");
  });

  it("tetap dalam batas panjang saat diberi akhiran", () => {
    const base = "a".repeat(SLUG_MAX);
    const result = pickUniqueSlug(base, new Set([base]));
    expect(result.length).toBeLessThanOrEqual(SLUG_MAX);
    expect(isValidSlug(result)).toBe(true);
  });
});

describe("eventInputSchema", () => {
  const base = { name: "Nikahan Andi", eventDate: "2026-12-20" };

  it("slug otomatis tidak divalidasi (dibuat ulang di server)", () => {
    expect(eventInputSchema.safeParse({ ...base, slug: "", slugTouched: "false" }).success).toBe(true);
  });

  it("slug manual harus valid", () => {
    expect(eventInputSchema.safeParse({ ...base, slug: "Slug Jelek!", slugTouched: "true" }).success).toBe(false);
    expect(eventInputSchema.safeParse({ ...base, slug: "andi-siti", slugTouched: "true" }).success).toBe(true);
  });

  it("menolak tanggal tidak valid", () => {
    expect(eventInputSchema.safeParse({ ...base, eventDate: "2026-13-40", slugTouched: "false" }).success).toBe(false);
  });
});
