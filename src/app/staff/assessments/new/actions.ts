"use server";

import { z } from "zod";
import { redirect } from "next/navigation";
import { requireRole } from "@/server/auth/require";
import { prisma } from "@/server/db";
import { getActiveTerm } from "@/server/academics/activeTerm";

export type CreateAssessmentState = { error?: string };

const schema = z.object({
  type: z.enum(["ASSIGNMENT", "TEST", "EXAM"]),
  title: z.string().min(3),
  description: z.string().max(2000).optional(),
  classroomId: z.string().min(1),
  subjectId: z.string().min(1),
  durationMinutes: z.coerce.number().int().positive().max(300).optional(),
  startsAt: z.string().optional(),
  endsAt: z.string().optional(),
});

export async function createAssessmentAction(
  _: CreateAssessmentState,
  formData: FormData,
): Promise<CreateAssessmentState> {
  const session = await requireRole("STAFF");
  const staff = await prisma.staffProfile.findUnique({ where: { userId: session.userId }, select: { id: true } });
  if (!staff) return { error: "Staff profile missing." };

  const term = await getActiveTerm();
  if (!term) return { error: "No active term configured." };

  const parsed = schema.safeParse({
    type: formData.get("type"),
    title: formData.get("title"),
    description: formData.get("description") || undefined,
    classroomId: formData.get("classroomId"),
    subjectId: formData.get("subjectId"),
    durationMinutes: formData.get("durationMinutes") || undefined,
    startsAt: (formData.get("startsAt") as string) || undefined,
    endsAt: (formData.get("endsAt") as string) || undefined,
  });
  if (!parsed.success) return { error: "Invalid form values." };

  // enforce: staff can only create for assigned class/subject
  const assigned = await prisma.teachingAssignment.count({
    where: { staffId: staff.id, classroomId: parsed.data.classroomId, subjectId: parsed.data.subjectId },
  });
  if (!assigned) return { error: "You are not assigned to that class/subject." };

  if (parsed.data.type !== "ASSIGNMENT" && !parsed.data.durationMinutes) {
    return { error: "Duration is required for tests/exams." };
  }

  const startsAt = parsed.data.startsAt ? new Date(parsed.data.startsAt) : null;
  const endsAt = parsed.data.endsAt ? new Date(parsed.data.endsAt) : null;

  const assessment = await prisma.assessment.create({
    data: {
      type: parsed.data.type,
      title: parsed.data.title,
      description: parsed.data.description,
      classroomId: parsed.data.classroomId,
      subjectId: parsed.data.subjectId,
      termId: term.id,
      createdById: staff.id,
      durationMinutes: parsed.data.type === "ASSIGNMENT" ? null : parsed.data.durationMinutes ?? null,
      startsAt,
      endsAt,
      isPublished: false,
      shuffleQuestions: true,
    },
    select: { id: true, type: true },
  });

  redirect(`/staff/assessments/${assessment.id}`);
}

