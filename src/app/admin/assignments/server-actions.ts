"use server";

import { z } from "zod";
import { redirect } from "next/navigation";
import { requireRole } from "@/server/auth/require";
import { prisma } from "@/server/db";

const schema = z.object({
  staffUserId: z.string().min(1),
  classroomId: z.string().min(1),
  subjectId: z.string().min(1),
});

export async function assignTeacherAction(formData: FormData) {
  const session = await requireRole("ADMIN");
  const parsed = schema.safeParse({
    staffUserId: formData.get("staffUserId"),
    classroomId: formData.get("classroomId"),
    subjectId: formData.get("subjectId"),
  });
  if (!parsed.success) return;

  const staff = await prisma.staffProfile.findUnique({ where: { userId: parsed.data.staffUserId }, select: { id: true } });
  if (!staff) return;

  await prisma.teachingAssignment.upsert({
    where: { staffId_classroomId_subjectId: { staffId: staff.id, classroomId: parsed.data.classroomId, subjectId: parsed.data.subjectId } },
    update: {},
    create: { staffId: staff.id, classroomId: parsed.data.classroomId, subjectId: parsed.data.subjectId },
  });

  await prisma.auditLog.create({
    data: { userId: session.userId, action: "ADMIN_TEACHER_ASSIGNED", meta: parsed.data },
  });

  redirect("/admin/assignments");
}

export async function removeTeacherAssignmentAction(id: string) {
  const session = await requireRole("ADMIN");
  await prisma.teachingAssignment.delete({ where: { id } });
  await prisma.auditLog.create({ data: { userId: session.userId, action: "ADMIN_TEACHER_UNASSIGNED", target: id } });
  redirect("/admin/assignments");
}

