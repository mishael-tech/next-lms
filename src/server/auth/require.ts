import { redirect } from "next/navigation";
import { getSession } from "@/server/auth/session";
import type { Role } from "@/generated/prisma/enums";

export async function requireSession() {
  const session = await getSession();
  if (!session) redirect("/login");
  return session;
}

export async function requireRole(role: Role) {
  const session = await requireSession();
  if (session.role !== role) redirect(`/${session.role.toLowerCase()}`);
  return session;
}

