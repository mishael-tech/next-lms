"use server";

import { z } from "zod";
import { redirect } from "next/navigation";
import { requireRole } from "@/server/auth/require";
import { prisma } from "@/server/db";

const schema = z.object({
  name: z.string().min(2),
  level: z.string().min(1),
});

export async function createClassAction(formData: FormData) {
  const session = await requireRole("ADMIN");
  const parsed = schema.safeParse({ name: formData.get("name"), level: formData.get("level") });
  if (!parsed.success) return;

  const c = await prisma.classroom.create({ data: parsed.data, select: { id: true } }).catch(() => null);
  if (!c) return;

  await prisma.auditLog.create({ data: { userId: session.userId, action: "ADMIN_CLASS_CREATED", target: c.id, meta: parsed.data } });
  redirect("/admin/classes");
}

export async function deleteClassAction(id: string) {
  const session = await requireRole("ADMIN");
  await prisma.classroom.delete({ where: { id } });
  await prisma.auditLog.create({ data: { userId: session.userId, action: "ADMIN_CLASS_DELETED", target: id } });
  redirect("/admin/classes");
}

