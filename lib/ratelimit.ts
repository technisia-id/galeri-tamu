import "server-only";
import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

// Rate limit presign upload per guest_token dan per IP. Batas IP longgar karena
// ratusan tamu bisa berbagi satu IP Wi-Fi venue (NAT).

const GUEST_LIMIT = 60; // foto per 10 menit per tamu
const IP_LIMIT = 600; // foto per 10 menit per IP
const DEMO_GUEST_LIMIT = 10; // foto demo per 10 menit per pengunjung
const DEMO_IP_LIMIT = 120; // foto demo per 10 menit per IP

type Limiters = { guest: Ratelimit; ip: Ratelimit; demoGuest: Ratelimit; demoIp: Ratelimit };

let limiters: Limiters | null | undefined;

function getLimiters(): Limiters | null {
  if (limiters !== undefined) return limiters;

  if (!process.env.UPSTASH_REDIS_REST_URL || !process.env.UPSTASH_REDIS_REST_TOKEN) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("UPSTASH_REDIS_REST_URL/UPSTASH_REDIS_REST_TOKEN belum di-set");
    }
    console.warn("[ratelimit] Upstash Redis belum dikonfigurasi; rate limit dimatikan (development).");
    limiters = null;
    return limiters;
  }

  const redis = Redis.fromEnv();
  limiters = {
    guest: new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(GUEST_LIMIT, "10 m"),
      prefix: "rl:upload:guest",
    }),
    ip: new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(IP_LIMIT, "10 m"),
      prefix: "rl:upload:ip",
    }),
    demoGuest: new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(DEMO_GUEST_LIMIT, "10 m"),
      prefix: "rl:demo:guest",
    }),
    demoIp: new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(DEMO_IP_LIMIT, "10 m"),
      prefix: "rl:demo:ip",
    }),
  };
  return limiters;
}

export type RateLimitResult = { ok: true } | { ok: false; retryAfterSeconds: number };

export async function limitUpload(guestToken: string, ip: string): Promise<RateLimitResult> {
  const l = getLimiters();
  if (!l) return { ok: true };

  const [byGuest, byIp] = await Promise.all([l.guest.limit(guestToken), l.ip.limit(ip)]);
  if (byGuest.success && byIp.success) return { ok: true };

  const reset = Math.max(byGuest.success ? 0 : byGuest.reset, byIp.success ? 0 : byIp.reset);
  return { ok: false, retryAfterSeconds: Math.max(1, Math.ceil((reset - Date.now()) / 1000)) };
}

/** Rate limit lebih ketat khusus feed publik `/demo` agar kuota Vercel & R2 tetap hemat. */
export async function limitDemoUpload(guestToken: string, ip: string): Promise<RateLimitResult> {
  const l = getLimiters();
  if (!l) return { ok: true };

  const [byGuest, byIp] = await Promise.all([l.demoGuest.limit(guestToken), l.demoIp.limit(ip)]);
  if (byGuest.success && byIp.success) return { ok: true };

  const reset = Math.max(byGuest.success ? 0 : byGuest.reset, byIp.success ? 0 : byIp.reset);
  return { ok: false, retryAfterSeconds: Math.max(1, Math.ceil((reset - Date.now()) / 1000)) };
}
