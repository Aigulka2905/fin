import { jwtVerify, SignJWT } from "jose";
import { cookies } from "next/headers";
import { NextRequest } from "next/server";
import { env } from "@/src/lib/env";

export type AuthPayload = {
  sub: string;
  email: string;
};

const secret = new TextEncoder().encode(env.JWT_SECRET);

export async function signAccessToken(payload: AuthPayload): Promise<string> {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(env.JWT_EXPIRES_IN)
    .sign(secret);
}

export async function verifyAccessToken(token: string): Promise<AuthPayload | null> {
  try {
    const { payload } = await jwtVerify(token, secret);
    if (typeof payload.sub !== "string" || typeof payload.email !== "string") {
      return null;
    }

    return { sub: payload.sub, email: payload.email };
  } catch (error) {
    console.error("JWT verify error", error);
    return null;
  }
}

export async function getAuthUserFromRequest(req: NextRequest): Promise<AuthPayload | null> {
  const token = req.cookies.get(env.COOKIE_NAME)?.value;
  if (!token) return null;
  return verifyAccessToken(token);
}

export async function getAuthUserFromCookies(): Promise<AuthPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(env.COOKIE_NAME)?.value;
  if (!token) return null;
  return verifyAccessToken(token);
}
