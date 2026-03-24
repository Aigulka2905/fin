import { NextRequest, NextResponse } from "next/server";
import { env } from "@/src/lib/env";
import { handleApiError, ok, fail } from "@/src/lib/api";
import { prisma } from "@/src/lib/prisma";
import { loginSchema } from "@/src/lib/validators/auth";
import { verifyPassword } from "@/src/lib/password";
import { signAccessToken } from "@/src/lib/auth";

// POST /api/auth/login
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const input = loginSchema.parse(body);

    const user = await prisma.user.findUnique({ where: { email: input.email } });
    if (!user) return fail("Неверный email или пароль", 401);

    const isValid = await verifyPassword(input.password, user.passwordHash);
    if (!isValid) return fail("Неверный email или пароль", 401);

    const token = await signAccessToken({ sub: user.id, email: user.email });

    const response = ok({
      id: user.id,
      email: user.email,
      companyName: user.companyName,
    });

    response.cookies.set({
      name: env.COOKIE_NAME,
      value: token,
      httpOnly: true,
      secure: env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 7,
      path: "/",
    });

    return response;
  } catch (error) {
    return handleApiError(error);
  }
}

// Для удобства logout в том же роуте
export async function DELETE() {
  const response = NextResponse.json({ success: true });
  response.cookies.set({
    name: env.COOKIE_NAME,
    value: "",
    expires: new Date(0),
    path: "/",
  });
  return response;
}
