import { SignJWT, jwtVerify } from "jose";
import { env } from "@/server/env";

const enc = new TextEncoder();
const secret = enc.encode(env.JWT_SECRET);

export type JwtRole = "STUDENT" | "STAFF" | "CASHIER" | "ADMIN";

export type AuthTokenPayload = {
  sub: string;
  role: JwtRole;
  sid: string;
};

export async function signAuthToken(payload: AuthTokenPayload) {
  return await new SignJWT({ role: payload.role, sid: payload.sid })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setSubject(payload.sub)
    .setExpirationTime("7d")
    .sign(secret);
}

export async function verifyAuthToken(token: string) {
  const { payload } = await jwtVerify(token, secret, { algorithms: ["HS256"] });
  const sub = payload.sub;
  const role = payload.role;
  const sid = payload.sid;

  if (typeof sub !== "string") throw new Error("Invalid token subject");
  if (role !== "STUDENT" && role !== "STAFF" && role !== "CASHIER" && role !== "ADMIN")
    throw new Error("Invalid token role");
  if (typeof sid !== "string") throw new Error("Invalid token session id");

  return { userId: sub, role, sid };
}

