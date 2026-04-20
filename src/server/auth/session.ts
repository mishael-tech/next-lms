import { getAuthCookie } from "@/server/auth/cookies";
import { verifyAuthToken } from "@/server/auth/jwt";
import { prisma } from "@/server/db";

export async function getSession() {
  const token = await getAuthCookie();
  if (!token) return null;

  try {
    const decoded = await verifyAuthToken(token);
    return decoded;
  } catch {
    return null;
  }
}

export async function getCurrentUser() {
  const session = await getSession();
  if (!session) return null;
  return await prisma.user.findUnique({
    where: { id: session.userId },
    select: { id: true, email: true, role: true, isActive: true },
  });
}

