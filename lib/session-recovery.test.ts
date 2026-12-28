import { describe, expect, it, vi } from "vitest";
import { androidChromeIntentUrl, isInAppBrowser } from "@/lib/auth-errors";
import {
  AUTH_BOUNCE_LIMIT,
  AUTH_BOUNCE_WINDOW_MS,
  SESSION_EXPIRED_HEADER,
  SESSION_EXPIRED_VALUE,
  clearAuthBounces,
  isDashboardRequest,
  isSessionExpiredResponse,
  recordAuthBounce,
  safeRedirectPath,
  withSessionRecovery,
} from "@/lib/session-recovery";

function expiredResponse(): Response {
  return new Response(JSON.stringify({ code: "SESSION_EXPIRED" }), {
    status: 401,
    headers: { [SESSION_EXPIRED_HEADER]: SESSION_EXPIRED_VALUE },
  });
}

function memoryStorage() {
  const map = new Map<string, string>();
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => {
      map.set(k, v);
    },
    removeItem: (k: string) => {
      map.delete(k);
    },
  };
}

describe("isInAppBrowser & androidChromeIntentUrl", () => {
  it("mendeteksi browser bawaan WhatsApp, Instagram, TikTok, dan WKWebView iOS", () => {
    expect(isInAppBrowser("Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 WhatsApp/2.24")).toBe(true);
    expect(isInAppBrowser("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0) Instagram 310.0")).toBe(true);
    expect(isInAppBrowser("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0) AppleWebKit/605.1.15 Mobile/15E148")).toBe(true);
  });

  it("tidak menandai Chrome atau Safari normal sebagai in-app browser", () => {
    expect(
      isInAppBrowser(
        "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1",
      ),
    ).toBe(false);
    expect(
      isInAppBrowser(
        "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36",
      ),
    ).toBe(false);
  });

  it("membuat intent URL Chrome Android dengan fallback", () => {
    const intent = androidChromeIntentUrl("https://galeritamu.online/login?redirect_url=%2Fevents");
    expect(intent).toContain("intent://galeritamu.online/login?redirect_url=%2Fevents");
    expect(intent).toContain("package=com.android.chrome");
    expect(androidChromeIntentUrl("bukan-url")).toBeNull();
  });
});

describe("safeRedirectPath", () => {
  const origin = "https://galeritamu.online";

  it("mengizinkan path internal dan menolak origin luar atau /login sendiri", () => {
    expect(safeRedirectPath("/events/abc?tab=photos", origin)).toBe("/events/abc?tab=photos");
    expect(safeRedirectPath("https://evil.example/phish", origin)).toBe("/events");
    expect(safeRedirectPath("/login", origin)).toBe("/events");
    expect(safeRedirectPath("/login/factor-one", origin)).toBe("/events");
    expect(safeRedirectPath(null, origin)).toBe("/events");
  });
});

describe("withSessionRecovery", () => {
  const origin = "https://galeritamu.online";

  it("hanya menyentuh request dashboard same-origin", () => {
    expect(isDashboardRequest("/events/123", origin)).toBe(true);
    expect(isDashboardRequest("/payments", origin)).toBe(true);
    expect(isDashboardRequest("/api/events/abc/feed", origin)).toBe(false);
    expect(isDashboardRequest("https://other.example/events", origin)).toBe(false);
  });

  it("mengulang request sekali setelah token berhasil diperbarui", async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(expiredResponse())
      .mockResolvedValueOnce(new Response("ok", { status: 200 }));
    const refresh = vi.fn(async () => "refreshed" as const);
    const onSignedOut = vi.fn();

    const wrapped = withSessionRecovery(fetchMock, { origin, refresh, onSignedOut });
    const res = await wrapped("/events/123", { method: "POST" });

    expect(res.status).toBe(200);
    expect(refresh).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(onSignedOut).not.toHaveBeenCalled();
  });

  it("memanggil onSignedOut saat sesi benar-benar sudah habis", async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValueOnce(expiredResponse());
    const refresh = vi.fn(async () => "signed-out" as const);
    const onSignedOut = vi.fn();

    const wrapped = withSessionRecovery(fetchMock, { origin, refresh, onSignedOut });
    const res = await wrapped("/payments", { method: "POST" });

    expect(isSessionExpiredResponse(res)).toBe(true);
    expect(onSignedOut).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("melewati 401 biasa tanpa header sesi basi", async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValueOnce(new Response("unauthorized", { status: 401 }));
    const refresh = vi.fn(async () => "refreshed" as const);
    const onSignedOut = vi.fn();

    const wrapped = withSessionRecovery(fetchMock, { origin, refresh, onSignedOut });
    const res = await wrapped("/events", { method: "POST" });

    expect(res.status).toBe(401);
    expect(refresh).not.toHaveBeenCalled();
    expect(onSignedOut).not.toHaveBeenCalled();
  });
});

describe("recordAuthBounce", () => {
  it("memutus putaran setelah melewati batas dalam jendela waktu", () => {
    const store = memoryStorage();
    const base = 1_700_000_000_000;

    for (let i = 0; i < AUTH_BOUNCE_LIMIT; i++) {
      expect(recordAuthBounce(store, base + i * 1000)).toBe(false);
    }
    expect(recordAuthBounce(store, base + 4000)).toBe(true);

    // Setelah jendela waktu lewat, hitungan kembali normal.
    expect(recordAuthBounce(store, base + AUTH_BOUNCE_WINDOW_MS + 5000)).toBe(false);

    clearAuthBounces(store);
    expect(recordAuthBounce(store, base + AUTH_BOUNCE_WINDOW_MS + 6000)).toBe(false);
  });
});
