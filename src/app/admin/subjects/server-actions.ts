"use server";

import { z } from "zod";
import { redirect } from "next/navigation";
import { requireRole } from "@/server/auth/require";
import { prisma } from "@/server/db";

const schema = z.object({
  code: z.string().min(2).max(10),
  name: z.string().min(2).max(100),
});

export async function createSubjectAction(formData: FormData) {
  const session = await requireRole("ADMIN");
  const parsed = schema.safeParse({ code: formData.get("code"), name: formData.get("name") });
  if (!parsed.success) return;

  const s = await prisma.subject.create({ data: { code: parsed.data.code.toUpperCase(), name: parsed.data.name }, select: { id: true } }).catch(() => null);
  if (!s) return;

  await prisma.auditLog.create({ data: { userId: session.userId, action: "ADMIN_SUBJECT_CREATED", target: s.id, meta: parsed.data } });
  redirect("/admin/subjects");
}

export async function deleteSubjectAction(id: string) {
  const session = await requireRole("ADMIN");
  await prisma.subject.delete({ where: { id } });
  await prisma.auditLog.create({ data: { userId: session.userId, action: "ADMIN_SUBJECT_DELETED", target: id } });
  redirect("/admin/subjects");
}

