import "server-only";
import { cookies } from "next/headers";
import { z } from "zod";
import { GUEST_TOKEN_COOKIE } from "./upload-rules";

// Tamu tidak login; identitasnya cookie guest_token (UUID). Cookie biasanya sudah
// dibuat proxy.ts saat membuka /e/[slug]; fungsi ini cadangan untuk route handler.

export const GUEST_TOKEN_MAX_AGE = 60 * 60 * 24 * 365;

export const guestTokenCookieOptions = {
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: GUEST_TOKEN_MAX_AGE,
} as const;

const guestTokenSchema = z.uuid();

export function isValidGuestToken(value: string | undefined): value is string {
  return guestTokenSchema.safeParse(value).success;
}

/** guest_token dari cookie, atau null jika belum ada / tidak valid. */
export async function readGuestToken(): Promise<string | null> {
  const value = (await cookies()).get(GUEST_TOKEN_COOKIE)?.value;
  return isValidGuestToken(value) ? value : null;
}

/** guest_token dari cookie; dibuat dan di-set ke response jika belum ada. Hanya di route handler. */
export async function getOrCreateGuestToken(): Promise<string> {
  const existing = await readGuestToken();
  if (existing) return existing;
  const token = crypto.randomUUID();
  (await cookies()).set(GUEST_TOKEN_COOKIE, token, guestTokenCookieOptions);
  return token;
}

/** IP klien. Di Vercel, x-forwarded-for diisi platform (entri pertama = klien). */
export function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  const first = forwarded?.split(",")[0]?.trim();
  return first || request.headers.get("x-real-ip") || "unknown";
}
