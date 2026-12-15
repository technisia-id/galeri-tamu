import { describe, expect, it } from "vitest";
import { computeStorageExpiresAt, DEFAULT_PLAN, getPlan, isPlanId, PLAN_IDS, PLANS } from "./plans";

describe("plans", () => {
  it("event baru memakai paket gratis", () => {
    expect(DEFAULT_PLAN).toBe("free");
  });

  it("batas paket sesuai brief", () => {
    expect(PLANS.free).toMatchObject({ photoLimit: 50, storageDays: 7, watermark: true, zipDownload: false });
    expect(PLANS.basic).toMatchObject({ priceIdr: 49_000, photoLimit: 500, storageDays: 30, zipDownload: true });
    expect(PLANS.premium).toMatchObject({ priceIdr: 99_000, photoLimit: 3_000, storageDays: 365, customCover: true });
  });

  it("setiap id paket punya definisi dengan id yang sama", () => {
    for (const id of PLAN_IDS) expect(getPlan(id).id).toBe(id);
  });

  it("isPlanId menolak nilai asing", () => {
    expect(isPlanId("basic")).toBe(true);
    expect(isPlanId("enterprise")).toBe(false);
  });

  it("masa simpan dihitung dari akhir hari acara WIB", () => {
    // 20 Des 2026 00:00 WIB = 19 Des 17:00 UTC; + (7 + 1) hari
    expect(computeStorageExpiresAt("free", "2026-12-20").toISOString()).toBe("2026-12-27T17:00:00.000Z");
  });

  it("tanggal tidak valid melempar error", () => {
    expect(() => computeStorageExpiresAt("free", "bukan-tanggal")).toThrow();
  });
});
