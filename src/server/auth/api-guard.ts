import type { Role } from "@/generated/prisma/enums";
import { getSession } from "@/server/auth/session";
import { AppError } from "@/server/http/errors";

export async function requireApiRole(role: Role) {
  const session = await getSession();
  if (!session) {
    throw new AppError({ status: 401, code: "UNAUTHENTICATED", message: "Sign in required." });
  }
  if (session.role !== role) {
    throw new AppError({ status: 403, code: "FORBIDDEN", message: "Forbidden." });
  }
  return session;
}

