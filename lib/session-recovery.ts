/**
 * Pemulihan sesi Clerk basi dan pemutus putaran (loop) login.
 *
 * Token sesi Clerk berlaku 60 detik dan diperbarui clerk-js di browser. Setelah
 * laptop tidur, tab didiamkan di latar, atau sinyal terputus, Server Action
 * pertama bisa terkirim dengan token lama. `auth.protect()` menolak request
 * tersebut dengan 404 HTML sehingga aksi organizer gagal tanpa penjelasan.
 *
 * Proxy kini mengembalikan JSON 401 dengan header `SESSION_EXPIRED_HEADER` untuk
 * Server Action dashboard tanpa sesi aktif. Penanda ini memastikan aksi belum
 * dieksekusi di server, sehingga aman diulang sekali setelah token diperbarui.
 *
 * Tanpa import agar aman dipakai bersama oleh proxy dan browser.
 */

export const SESSION_EXPIRED_HEADER = "x-galeritamu-auth";
export const SESSION_EXPIRED_VALUE = "expired";
export const SESSION_EXPIRED_MESSAGE = "Sesi Anda telah berakhir. Silakan masuk kembali.";

export function isSessionExpiredResponse(res: Response): boolean {
  return res.status === 401 && res.headers.get(SESSION_EXPIRED_HEADER) === SESSION_EXPIRED_VALUE;
}

export type RefreshOutcome = "refreshed" | "signed-out" | "unavailable";

export interface SessionRecoveryOptions {
  /** Origin halaman ini; request ke origin lain dilewatkan tanpa diubah. */
  origin: string;
  refresh: () => Promise<RefreshOutcome>;
  onSignedOut: () => void;
}

function requestUrl(input: RequestInfo | URL): string {
  if (typeof input === "string") return input;
  if (input instanceof URL) return input.toString();
  return input.url;
}

/** Hanya request same-origin ke rute dashboard (/events, /payments) yang dilindungi Clerk. */
export function isDashboardRequest(input: RequestInfo | URL, origin: string): boolean {
  let url: URL;
  try {
    url = new URL(requestUrl(input), origin);
  } catch {
    return false;
  }
  return (
    url.origin === origin &&
    (url.pathname === "/events" ||
      url.pathname.startsWith("/events/") ||
      url.pathname === "/payments" ||
      url.pathname.startsWith("/payments/"))
  );
}

/**
 * Membungkus `fetch` agar request dashboard yang ditolak proxy karena sesi basi
 * otomatis diulang sekali setelah token Clerk diperbarui. Kegagalan bersamaan
 * berbagi satu kali proses pembaruan token.
 */
export function withSessionRecovery(
  fetchImpl: typeof fetch,
  options: SessionRecoveryOptions,
): typeof fetch {
  let inFlight: Promise<RefreshOutcome> | null = null;
  const refreshOnce = () => {
    inFlight ??= options.refresh().finally(() => {
      inFlight = null;
    });
    return inFlight;
  };

  return async (input: RequestInfo | URL, init?: RequestInit) => {
    if (!isDashboardRequest(input, options.origin)) return fetchImpl(input, init);

    // Body dari objek Request hanya bisa dibaca sekali; salin sebelum dikirim untuk jaga-jaga retry.
    const spare = input instanceof Request ? input.clone() : null;
    const res = await fetchImpl(input, init);
    if (!isSessionExpiredResponse(res)) return res;

    let outcome: RefreshOutcome;
    try {
      outcome = await refreshOnce();
    } catch {
      outcome = "unavailable";
    }
    if (outcome === "signed-out") options.onSignedOut();
    if (outcome !== "refreshed") return res;

    const retried = await fetchImpl(spare ?? input, init);
    if (isSessionExpiredResponse(retried)) options.onSignedOut();
    return retried;
  };
}

/**
 * Validasi `redirect_url`: hanya ikuti path internal situs ini dan tolak `/login`
 * supaya tidak membentuk putaran pengalihan ke halaman login sendiri.
 */
export function safeRedirectPath(raw: string | null | undefined, origin: string): string {
  if (!raw) return "/events";
  try {
    const target = new URL(raw, origin);
    if (target.origin !== origin) return "/events";
    if (target.pathname === "/login" || target.pathname.startsWith("/login/")) return "/events";
    return `${target.pathname}${target.search}`;
  } catch {
    return "/events";
  }
}

/**
 * Pemutus putaran /login ⇄ /events.
 *
 * Saat browser mengira sudah login tetapi server menolak sesi (mis. jam perangkat
 * meleset atau cookie diblokir), halaman login mengalihkan ke dashboard lalu server
 * mengembalikan ke login terus-menerus. Setelah melebihi batas, halaman berhenti
 * mengalihkan dan menampilkan tombol pemulihan.
 */
export const AUTH_BOUNCE_KEY = "gt_auth_bounce";
export const AUTH_BOUNCE_LIMIT = 3;
export const AUTH_BOUNCE_WINDOW_MS = 60_000;

type KeyValueStore = Pick<Storage, "getItem" | "setItem" | "removeItem">;

/** Catat satu pengalihan otomatis; mengembalikan `true` bila sudah melewati batas. */
export function recordAuthBounce(store: KeyValueStore | null, now: number = Date.now()): boolean {
  if (!store) return false;
  try {
    const parsed: unknown = JSON.parse(store.getItem(AUTH_BOUNCE_KEY) ?? "[]");
    const recent = (Array.isArray(parsed) ? parsed : []).filter(
      (t): t is number => typeof t === "number" && t <= now && now - t < AUTH_BOUNCE_WINDOW_MS,
    );
    recent.push(now);
    store.setItem(AUTH_BOUNCE_KEY, JSON.stringify(recent));
    return recent.length > AUTH_BOUNCE_LIMIT;
  } catch {
    // Storage diblokir (mode privat / in-app browser): jangan memblokir alur login.
    return false;
  }
}

export function clearAuthBounces(store: KeyValueStore | null): void {
  try {
    store?.removeItem(AUTH_BOUNCE_KEY);
  } catch {
    // Lihat recordAuthBounce.
  }
}

/** sessionStorage, atau null bila browser menolak aksesnya. */
export function sessionStore(): KeyValueStore | null {
  try {
    return typeof window === "undefined" ? null : window.sessionStorage;
  } catch {
    return null;
  }
}
