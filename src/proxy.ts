import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { SESSION_COOKIE_NAME } from "@/lib/constants";
import { verifySessionToken } from "@/lib/auth/jwt";

const PUBLIC_PATHS = ["/login"];

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Abaikan API routes, aset statis, dan Next internal
  if (
    pathname.startsWith("/api") ||
    pathname.startsWith("/_next") ||
    pathname.startsWith("/images") ||
    pathname === "/favicon.ico"
  ) {
    return NextResponse.next();
  }

  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = token ? await verifySessionToken(token) : null;

  const isPublic = PUBLIC_PATHS.some((p) => pathname.startsWith(p));

  if (!session && !isPublic) {
    const loginUrl = new URL("/login", request.url);
    if (pathname !== "/") {
      loginUrl.searchParams.set("redirect", pathname);
    }
    return NextResponse.redirect(loginUrl);
  }

  if (session && (isPublic || pathname === "/")) {
    const defaultRoute =
      session.role === "admin" ? "/admin/verifikasi" : "/dashboard";
    return NextResponse.redirect(new URL(defaultRoute, request.url));
  }

  // Proteksi halaman /admin/* hanya untuk role admin (log boleh juga kepala_sekolah)
  if (session && pathname.startsWith("/admin")) {
    const isLogPage = pathname.startsWith("/admin/log");
    const allowed =
      session.role === "admin" ||
      (isLogPage && session.role === "kepala_sekolah");
    if (!allowed) {
      return NextResponse.redirect(new URL("/dashboard", request.url));
    }
  }

  // Proteksi halaman /laporan hanya untuk admin dan kepala_sekolah
  if (
    session &&
    pathname.startsWith("/laporan") &&
    session.role !== "admin" &&
    session.role !== "kepala_sekolah"
  ) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|images/).*)"],
};
