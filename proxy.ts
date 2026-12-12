import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";

const AUTH_PAGES = [
  "/sign-in",
  "/sign-up",
  "/verify",
  "/forgot-password",
];

const PROTECTED_PREFIXES = [
  "/dashboard",
  "/feed",
  "/buy-me-coffee",
  "/thread",
  "/connections",
  "/nearby",
  "/inbox",
  "/vibe-card",
  "/notifications",
  "/saved",
  "/settings",
  "/onboarding",
];

/** Exact paths only (the wish-create page is protected; /wish/[id] links stay public). */
const PROTECTED_EXACT = ["/wish"];

const SECRET =
  process.env.NEXTAUTH_SECRET ?? process.env.NEXT_AUTH_SECRET;

function matchesPrefix(pathname: string, prefix: string): boolean {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

export async function proxy(request: NextRequest) {
  const token = await getToken({ req: request, secret: SECRET });
  const { pathname } = request.nextUrl;

  const isAuthPage = AUTH_PAGES.some((page) => matchesPrefix(pathname, page));
  const isProtected =
    PROTECTED_PREFIXES.some((prefix) => matchesPrefix(pathname, prefix)) ||
    PROTECTED_EXACT.includes(pathname);

  if (token && (isAuthPage || pathname === "/")) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  if (!token && isProtected) {
    const signInUrl = new URL("/sign-in", request.url);
    signInUrl.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(signInUrl);
  }

  const response = NextResponse.next();
  response.headers.set("x-request-id", request.headers.get("x-request-id") ?? crypto.randomUUID());
  return response;
}

export const config = {
  matcher: [
    "/",
    "/sign-in",
    "/sign-up",
    "/verify/:path*",
    "/forgot-password",
    "/dashboard/:path*",
    "/feed/:path*",
    "/wish",
    "/buy-me-coffee/:path*",
    "/thread/:path*",
    "/connections/:path*",
    "/nearby/:path*",
    "/inbox/:path*",
    "/vibe-card/:path*",
    "/notifications/:path*",
    "/saved/:path*",
    "/settings/:path*",
    "/onboarding/:path*",
  ],
};
