import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import jwt from "jsonwebtoken";

/**
 * Node.js runtime wymagany dla jsonwebtoken
 */
export const runtime = "nodejs";

const JWT_SECRET = process.env.JWT_SECRET!;

// Publiczne strony (bez logowania)
const publicPaths = ["/login", "/register"];

// Strony wymagające zalogowania
const protectedPaths = [
  "/",
  "/upload-video",
  "/canal",
  "/watch",
  "/profile",
];

// Funkcja pomocnicza do sprawdzenia, czy path pasuje do protectedPaths
function isProtectedPath(pathname: string) {
  // obsługa /watch/:id i /profile/:id
  if (pathname.startsWith("/watch/") || pathname.startsWith("/profile/")) return true;
  return protectedPaths.includes(pathname);
}

export function middleware(req: NextRequest) {
  const url = req.nextUrl.clone();
  const pathname = req.nextUrl.pathname.replace(/\/$/, "") || "/";
  const token = req.cookies.get("kubixfiut_token")?.value;

  // ======================
  // 1️⃣ Publiczne strony
  // ======================
  if (publicPaths.includes(pathname)) {
    if (token) {
      // jeśli zalogowany → przekieruj na /
      try {
        jwt.verify(token, JWT_SECRET);
        url.pathname = "/";
        return NextResponse.redirect(url);
      } catch {
        // niepoprawny token → pozwól wejść
      }
    }
    return NextResponse.next();
  }

  // ======================
  // 2️⃣ Strony wymagające zalogowania
  // ======================
  if (isProtectedPath(pathname)) {
    if (!token) {
      // brak tokenu → /login
      url.pathname = "/login";
      return NextResponse.redirect(url);
    }

    // weryfikacja tokena
    try {
      jwt.verify(token, JWT_SECRET);
      return NextResponse.next();
    } catch {
      url.pathname = "/login";
      return NextResponse.redirect(url);
    }
  }

  // ======================
  // 3️⃣ Wszystko inne → zezwól
  // ======================
  return NextResponse.next();
}

/**
 * ======================
 * 4️⃣ MATCHER
 * ======================
 * Middleware NIE DOTYKA:
 * - obrazów
 * - fontów
 * - css/js
 * - _next/*
 * - api/*
 */
export const config = {
  matcher: [
    "/((?!api|_next|favicon.ico|.*\\.(?:png|jpg|jpeg|gif|webp|svg|ico|css|js|map|woff|woff2|ttf|otf)).*)",
  ],
};