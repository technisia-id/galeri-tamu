import { NextResponse, type NextFetchEvent, type NextRequest } from "next/server";
import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { GUEST_TOKEN_COOKIE } from "@/lib/upload-rules";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const isDashboard = createRouteMatcher(["/events(.*)", "/payments(.*)"]);

// Dashboard: belum masuk -> diarahkan ke /login (URL asal dibawa Clerk lewat `redirect_url`).
// Sudah masuk tapi membuka /login (mis. tombol "Masuk" di landing) -> langsung ke dashboard.
// Validasi user + cek kepemilikan event tetap di server lewat requireUser() dan lib/events.ts.
const withClerk = clerkMiddleware(async (auth, request) => {
  if (isDashboard(request)) {
    await auth.protect();
    return;
  }
  if (request.nextUrl.pathname === "/login") {
    const { userId } = await auth();
    if (userId) return NextResponse.redirect(new URL(safeRedirectPath(request), request.url));
  }
}, {
  // Ditulis eksplisit agar tidak bergantung pada env NEXT_PUBLIC_CLERK_SIGN_IN_URL.
  signInUrl: "/login",
  signUpUrl: "/login",
});

/** `redirect_url` hanya diikuti jika menuju halaman di situs ini (cegah open redirect). */
function safeRedirectPath(request: NextRequest): string {
  const raw = request.nextUrl.searchParams.get("redirect_url");
  if (!raw) return "/events";
  try {
    const target = new URL(raw, request.url);
    if (target.origin !== request.nextUrl.origin) return "/events";
    return `${target.pathname}${target.search}`;
  } catch {
    return "/events";
  }
}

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
  matcher: ["/events/:path*", "/payments/:path*", "/login/:path*", "/e/:path*", "/demo/:path*"],
};
