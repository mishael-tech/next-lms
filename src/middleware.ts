import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { verifyAuthToken } from "@/server/auth/jwt";
import { env } from "@/server/env";

const PUBLIC_PATHS = new Set([
  "/",
  "/login",
  "/register",
]);

function isPublicPath(pathname: string) {
  if (PUBLIC_PATHS.has(pathname)) return true;
  if (pathname.startsWith("/api/auth/")) return true;
  return false;
}

function requiredRoleForPath(pathname: string) {
  if (pathname.startsWith("/admin") || pathname.startsWith("/api/admin")) return "ADMIN";
  if (pathname.startsWith("/staff") || pathname.startsWith("/api/staff")) return "STAFF";
  if (pathname.startsWith("/cashier") || pathname.startsWith("/api/cashier")) return "CASHIER";
  if (pathname.startsWith("/student") || pathname.startsWith("/api/student")) return "STUDENT";
  return null;
}

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (isPublicPath(pathname)) return NextResponse.next();

  const requiredRole = requiredRoleForPath(pathname);
  if (!requiredRole) return NextResponse.next();

  const token = req.cookies.get(env.COOKIE_NAME)?.value ?? null;
  if (!token) {
    const url = new URL("/login", req.url);
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }

  try {
    const session = await verifyAuthToken(token);
    if (session.role !== requiredRole) return NextResponse.redirect(new URL(`/${session.role.toLowerCase()}`, req.url));
    return NextResponse.next();
  } catch {
    const url = new URL("/login", req.url);
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|gif|webp|svg|ico)$).*)"],
};

