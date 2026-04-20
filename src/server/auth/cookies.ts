import { cookies } from "next/headers";
import { env } from "@/server/env";

export async function setAuthCookie(token: string) {
  const store = await cookies();
  store.set(env.COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function clearAuthCookie() {
  const store = await cookies();
  store.set(env.COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

export async function getAuthCookie() {
  const store = await cookies();
  return store.get(env.COOKIE_NAME)?.value ?? null;
}

