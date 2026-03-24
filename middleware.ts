import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { jwtVerify } from "jose";

const COOKIE_NAME = process.env.COOKIE_NAME ?? "bg_session";
const PUBLIC_API = new Set(["/api/auth/login"]);

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (!pathname.startsWith("/api")) {
    return NextResponse.next();
  }

  if (PUBLIC_API.has(pathname)) {
    return NextResponse.next();
  }

  const token = req.cookies.get(COOKIE_NAME)?.value;
  if (!token) {
    return NextResponse.json({ success: false, message: "Не авторизован" }, { status: 401 });
  }

  try {
    await jwtVerify(
      token,
      new TextEncoder().encode(process.env.JWT_SECRET ?? "unsafe-dev-secret-change-me-1234567890"),
    );
    return NextResponse.next();
  } catch (error) {
    console.error("Middleware auth error", error);
    return NextResponse.json({ success: false, message: "Сессия недействительна" }, { status: 401 });
  }
}

export const config = {
  matcher: ["/api/:path*"],
};
