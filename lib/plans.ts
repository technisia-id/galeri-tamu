// Satu-satunya sumber kebenaran untuk batas paket. Jangan menulis angka paket
// di tempat lain; baca dari sini.

export const PLAN_IDS = ["free", "basic", "premium"] as const;
export type PlanId = (typeof PLAN_IDS)[number];

export type PlanDefinition = {
  id: PlanId;
  name: string;
  /** Harga sekali bayar per event, dalam rupiah. */
  priceIdr: number;
  photoLimit: number;
  /** Lama foto disimpan, dihitung dari hari acara. */
  storageDays: number;
  /** Watermark di slideshow. */
  watermark: boolean;
  /** Boleh unduh semua foto sebagai ZIP. */
  zipDownload: boolean;
  premiumThemes: boolean;
  customCover: boolean;
};

export const PLANS: Record<PlanId, PlanDefinition> = {
  free: {
    id: "free",
    name: "Gratis",
    priceIdr: 0,
    photoLimit: 50,
    storageDays: 7,
    watermark: true,
    zipDownload: false,
    premiumThemes: false,
    customCover: true,
  },
  basic: {
    id: "basic",
    name: "Basic",
    priceIdr: 49_000,
    photoLimit: 500,
    storageDays: 30,
    watermark: false,
    zipDownload: true,
    premiumThemes: false,
    customCover: true,
  },
  premium: {
    id: "premium",
    name: "Premium",
    priceIdr: 99_000,
    photoLimit: 3_000,
    storageDays: 365,
    watermark: false,
    zipDownload: true,
    premiumThemes: true,
    customCover: true,
  },
};

export const DEFAULT_PLAN: PlanId = "free";

export function getPlan(id: PlanId): PlanDefinition {
  return PLANS[id];
}

export function isPlanId(value: string): value is PlanId {
  return (PLAN_IDS as readonly string[]).includes(value);
}

/** Urutan paket: free < basic < premium (sama dengan urutan enum plan_t di Postgres). */
export function planRank(id: PlanId): number {
  return PLAN_IDS.indexOf(id);
}

/**
 * Harga naik paket dari `from` ke `to`: selisih harga (yang sudah dibayar tidak ditagih
 * lagi). `null` jika bukan kenaikan paket.
 */
export function upgradePriceIdr(from: PlanId, to: PlanId): number | null {
  if (planRank(to) <= planRank(from)) return null;
  return getPlan(to).priceIdr - getPlan(from).priceIdr;
}

/** 7 -> "7 hari", 365 -> "1 tahun". */
export function formatStorageDays(days: number): string {
  return days % 365 === 0 ? `${days / 365} tahun` : `${days} hari`;
}

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Batas simpan foto: akhir hari acara (WIB) ditambah masa simpan paket.
 * `eventDate` berformat YYYY-MM-DD (kolom DATE).
 */
export function computeStorageExpiresAt(plan: PlanId, eventDate: string): Date {
  const startOfEventDay = new Date(`${eventDate}T00:00:00+07:00`);
  if (Number.isNaN(startOfEventDay.getTime())) {
    throw new Error(`Tanggal acara tidak valid: ${eventDate}`);
  }
  return new Date(startOfEventDay.getTime() + (getPlan(plan).storageDays + 1) * DAY_MS);
}

export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}
