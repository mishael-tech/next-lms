"use server";

import { z } from "zod";
import { redirect } from "next/navigation";
import { requireRole } from "@/server/auth/require";
import { prisma } from "@/server/db";

const sessionSchema = z.object({
  name: z.string().min(4),
});

export async function createSessionAction(formData: FormData) {
  const session = await requireRole("ADMIN");
  const parsed = sessionSchema.safeParse({ name: formData.get("name") });
  if (!parsed.success) return;

  const s = await prisma.academicSession.create({ data: { name: parsed.data.name, isActive: false }, select: { id: true } }).catch(() => null);
  if (!s) return;
  await prisma.auditLog.create({ data: { userId: session.userId, action: "ADMIN_SESSION_CREATED", target: s.id, meta: parsed.data } });
  redirect("/admin/sessions");
}

const termSchema = z.object({
  academicSessionId: z.string().min(1),
  name: z.enum(["FIRST", "SECOND", "THIRD"]),
  startsAt: z.string().min(1),
  endsAt: z.string().min(1),
  feeAmount: z.coerce.number().int().positive(),
});

export async function createOrUpdateTermAction(formData: FormData) {
  const session = await requireRole("ADMIN");
  const parsed = termSchema.safeParse({
    academicSessionId: formData.get("academicSessionId"),
    name: formData.get("name"),
    startsAt: formData.get("startsAt"),
    endsAt: formData.get("endsAt"),
    feeAmount: formData.get("feeAmount"),
  });
  if (!parsed.success) return;

  const term = await prisma.term.upsert({
    where: { academicSessionId_name: { academicSessionId: parsed.data.academicSessionId, name: parsed.data.name } },
    update: {
      startsAt: new Date(parsed.data.startsAt),
      endsAt: new Date(parsed.data.endsAt),
      feeAmount: parsed.data.feeAmount,
    },
    create: {
      academicSessionId: parsed.data.academicSessionId,
      name: parsed.data.name,
      startsAt: new Date(parsed.data.startsAt),
      endsAt: new Date(parsed.data.endsAt),
      feeAmount: parsed.data.feeAmount,
      isActive: false,
    },
    select: { id: true },
  });

  await prisma.auditLog.create({ data: { userId: session.userId, action: "ADMIN_TERM_UPSERT", target: term.id, meta: parsed.data } });
  redirect("/admin/sessions");
}

export async function setActiveTermAction(termId: string) {
  const session = await requireRole("ADMIN");
  await prisma.$transaction(async (tx) => {
    await tx.term.updateMany({ data: { isActive: false } });
    const term = await tx.term.update({ where: { id: termId }, data: { isActive: true }, select: { academicSessionId: true } });
    await tx.academicSession.updateMany({ data: { isActive: false } });
    await tx.academicSession.update({ where: { id: term.academicSessionId }, data: { isActive: true } });
  });
  await prisma.auditLog.create({ data: { userId: session.userId, action: "ADMIN_TERM_SET_ACTIVE", target: termId } });
  redirect("/admin/sessions");
}

