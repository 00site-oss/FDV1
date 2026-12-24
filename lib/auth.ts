import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import { one } from "./db";

const COOKIE = "fd_session";

function secret() {
  const s = process.env.SESSION_SECRET;
  if (!s) {
    if (process.env.NODE_ENV === "production") throw new Error("SESSION_SECRET is not set");
    return new TextEncoder().encode("dev-only-secret-change-me");
  }
  return new TextEncoder().encode(s);
}

export type SessionUser = {
  id: number;
  email: string;
  name: string | null;
  role: "user" | "admin";
  country: string;
};

export async function createSession(userId: number) {
  const token = await new SignJWT({ uid: userId })
    .setProtectedHeader({ alg: "HS256" })
    .setExpirationTime("30d")
    .sign(secret());
  cookies().set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
}

export function destroySession() {
  cookies().delete(COOKIE);
}

export async function currentUser(): Promise<SessionUser | null> {
  const token = cookies().get(COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret());
    return await one<SessionUser>(
      "SELECT id, email, name, role, country FROM users WHERE id = $1 AND deleted_at IS NULL",
      [payload.uid as number]
    );
  } catch {
    return null;
  }
}
