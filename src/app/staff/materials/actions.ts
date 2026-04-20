"use server";

import { z } from "zod";
import { redirect } from "next/navigation";
import { requireRole } from "@/server/auth/require";
import { prisma } from "@/server/db";
import { getActiveTerm } from "@/server/academics/activeTerm";
import { saveUpload } from "@/server/uploads/save";

export type MaterialActionState = { error?: string };

const schema = z.object({
  title: z.string().min(3),
  description: z.string().max(2000).optional(),
  classroomId: z.string().min(1),
  subjectId: z.string().min(1),
});

export async function uploadMaterialAction(
  _: MaterialActionState,
  formData: FormData,
): Promise<MaterialActionState> {
  const session = await requireRole("STAFF");
  const staff = await prisma.staffProfile.findUnique({ where: { userId: session.userId }, select: { id: true } });
  if (!staff) return { error: "Staff profile missing." };

  const term = await getActiveTerm();
  if (!term) return { error: "No active term configured." };

  const parsed = schema.safeParse({
    title: formData.get("title"),
    description: formData.get("description") || undefined,
    classroomId: formData.get("classroomId"),
    subjectId: formData.get("subjectId"),
  });
  if (!parsed.success) return { error: "Invalid form values." };

  const assigned = await prisma.teachingAssignment.count({
    where: { staffId: staff.id, classroomId: parsed.data.classroomId, subjectId: parsed.data.subjectId },
  });
  if (!assigned) return { error: "You are not assigned to that class/subject." };

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) return { error: "Upload a file (image for now)." };

  const saved = await saveUpload(file).catch(() => null);
  if (!saved) return { error: "Could not save upload. Please try again." };

  await prisma.studyMaterial.create({
    data: {
      title: parsed.data.title,
      description: parsed.data.description,
      fileUrl: saved.urlPath,
      classroomId: parsed.data.classroomId,
      subjectId: parsed.data.subjectId,
      termId: term.id,
      createdById: staff.id,
    },
  });

  redirect("/staff/materials");
}

export async function deleteMaterialAction(materialId: string) {
  const session = await requireRole("STAFF");
  const staff = await prisma.staffProfile.findUnique({ where: { userId: session.userId }, select: { id: true } });
  if (!staff) return;

  const mat = await prisma.studyMaterial.findUnique({ where: { id: materialId }, select: { id: true, createdById: true } });
  if (!mat || mat.createdById !== staff.id) return;

  await prisma.studyMaterial.delete({ where: { id: materialId } });
  redirect("/staff/materials");
}

