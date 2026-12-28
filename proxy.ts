import { NextResponse, type NextFetchEvent, type NextRequest } from "next/server";
import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import {
  SESSION_EXPIRED_HEADER,
  SESSION_EXPIRED_MESSAGE,
  SESSION_EXPIRED_VALUE,
  safeRedirectPath,
} from "@/lib/session-recovery";
import { GUEST_TOKEN_COOKIE } from "@/lib/upload-rules";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const isDashboard = createRouteMatcher(["/events(.*)", "/payments(.*)"]);

function isServerActionRequest(request: NextRequest): boolean {
  return request.method === "POST" && request.headers.has("next-action");
}

function sessionExpiredResponse(): NextResponse {
  return NextResponse.json(
    { message: SESSION_EXPIRED_MESSAGE, code: "SESSION_EXPIRED" },
    {
      status: 401,
      headers: {
        [SESSION_EXPIRED_HEADER]: SESSION_EXPIRED_VALUE,
        "cache-control": "no-store",
      },
    },
  );
}

// Dashboard: belum masuk -> diarahkan ke /login (URL asal dibawa Clerk lewat `redirect_url`).
// Untuk Server Action dengan token basi -> 401 JSON + header khusus agar SessionRecovery bisa
// memperbarui token lalu mengulang aksi secara otomatis (bukan 404 HTML dari auth.protect).
// Sudah masuk tapi membuka /login (mis. tombol "Masuk" di landing) -> langsung ke dashboard,
// kecuali ?session_reset=1 yang dipakai untuk memutus sesi basi/berputar.
// Validasi user + cek kepemilikan event tetap di server lewat requireUser() dan lib/events.ts.
const withClerk = clerkMiddleware(async (auth, request) => {
  if (isDashboard(request)) {
    if (isServerActionRequest(request)) {
      const { userId } = await auth();
      if (!userId) return sessionExpiredResponse();
      return;
    }
    await auth.protect();
    return;
  }
  if (
    request.nextUrl.pathname === "/login" &&
    request.nextUrl.searchParams.get("session_reset") !== "1"
  ) {
    const { userId } = await auth();
    if (userId) {
      const target = safeRedirectPath(
        request.nextUrl.searchParams.get("redirect_url"),
        request.nextUrl.origin,
      );
      return NextResponse.redirect(new URL(target, request.url));
    }
  }
}, {
  // Ditulis eksplisit agar tidak bergantung pada env NEXT_PUBLIC_CLERK_SIGN_IN_URL.
  signInUrl: "/login",
  signUpUrl: "/login",
  // Layani Clerk Frontend API dari origin sendiri (/__clerk) bila NEXT_PUBLIC_CLERK_PROXY_URL
  // diaktifkan — mencegah blokir ISP / Safari ketat / browser bawaan aplikasi terhadap clerk.<domain>.
  frontendApiProxy: { enabled: Boolean(process.env.NEXT_PUBLIC_CLERK_PROXY_URL) },
});

export function proxy(request: NextRequest, event: NextFetchEvent) {
  // Halaman tamu & demo publik tidak menyentuh Clerk sama sekali.
  if (
    request.nextUrl.pathname.startsWith("/e/") ||
    request.nextUrl.pathname === "/demo" ||
    request.nextUrl.pathname.startsWith("/demo/")
  ) {
    return withGuestToken(request);
  }
  return withClerk(request, event);
}

/** Halaman tamu: pastikan ada cookie guest_token (UUID) sebelum tamu mulai upload. */
function withGuestToken(request: NextRequest) {
  const current = request.cookies.get(GUEST_TOKEN_COOKIE)?.value;
  const response = NextResponse.next();
  if (current && UUID_PATTERN.test(current)) return response;

  response.cookies.set(GUEST_TOKEN_COOKIE, crypto.randomUUID(), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });
  return response;
}

export const config = {
  matcher: [
    "/events/:path*",
    "/payments/:path*",
    "/login/:path*",
    "/__clerk/:path*",
    "/e/:path*",
    "/demo/:path*",
  ],
};
