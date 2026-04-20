"use server";

import { z } from "zod";
import { redirect } from "next/navigation";
import { requireRole } from "@/server/auth/require";
import { prisma } from "@/server/db";
import { AppError } from "@/server/http/errors";

const updateSchema = z.object({
  title: z.string().min(3),
  description: z.string().max(2000).optional(),
  durationMinutes: z.coerce.number().int().positive().max(300).optional(),
  startsAt: z.string().optional(),
  endsAt: z.string().optional(),
  shuffleQuestions: z.coerce.boolean().optional(),
});

async function assertOwnership(params: { userId: string; assessmentId: string }) {
  const staff = await prisma.staffProfile.findUnique({ where: { userId: params.userId }, select: { id: true } });
  if (!staff) throw new AppError({ status: 400, code: "STAFF_PROFILE_MISSING", message: "Staff profile missing." });

  const assessment = await prisma.assessment.findUnique({
    where: { id: params.assessmentId },
    select: { id: true, createdById: true, type: true },
  });
  if (!assessment) throw new AppError({ status: 404, code: "NOT_FOUND", message: "Assessment not found." });
  if (assessment.createdById !== staff.id) throw new AppError({ status: 403, code: "FORBIDDEN", message: "Forbidden." });
  return { staffId: staff.id, assessmentType: assessment.type };
}

export async function updateAssessmentAction(assessmentId: string, formData: FormData) {
  const session = await requireRole("STAFF");
  const { assessmentType } = await assertOwnership({ userId: session.userId, assessmentId });

  const parsed = updateSchema.safeParse({
    title: formData.get("title"),
    description: formData.get("description") || undefined,
    durationMinutes: formData.get("durationMinutes") || undefined,
    startsAt: (formData.get("startsAt") as string) || undefined,
    endsAt: (formData.get("endsAt") as string) || undefined,
    shuffleQuestions: formData.get("shuffleQuestions") ? true : false,
  });
  if (!parsed.success) redirect(`/staff/assessments/${assessmentId}`);

  if (assessmentType !== "ASSIGNMENT" && !parsed.data.durationMinutes) {
    redirect(`/staff/assessments/${assessmentId}`);
  }

  await prisma.assessment.update({
    where: { id: assessmentId },
    data: {
      title: parsed.data.title,
      description: parsed.data.description,
      durationMinutes: assessmentType === "ASSIGNMENT" ? null : parsed.data.durationMinutes ?? null,
      startsAt: parsed.data.startsAt ? new Date(parsed.data.startsAt) : null,
      endsAt: parsed.data.endsAt ? new Date(parsed.data.endsAt) : null,
      shuffleQuestions: parsed.data.shuffleQuestions ?? true,
    },
  });

  redirect(`/staff/assessments/${assessmentId}`);
}

export async function togglePublishAction(assessmentId: string) {
  const session = await requireRole("STAFF");
  await assertOwnership({ userId: session.userId, assessmentId });

  const current = await prisma.assessment.findUnique({
    where: { id: assessmentId },
    select: { isPublished: true, type: true, _count: { select: { questions: true } } },
  });
  if (!current) throw new AppError({ status: 404, code: "NOT_FOUND", message: "Assessment not found." });

  if (!current.isPublished && current.type !== "ASSIGNMENT" && current._count.questions === 0) {
    throw new AppError({ status: 400, code: "NO_QUESTIONS", message: "Add at least one question before publishing." });
  }

  await prisma.assessment.update({ where: { id: assessmentId }, data: { isPublished: !current.isPublished } });
  redirect(`/staff/assessments/${assessmentId}`);
}

export async function deleteAssessmentAction(assessmentId: string) {
  const session = await requireRole("STAFF");
  await assertOwnership({ userId: session.userId, assessmentId });

  await prisma.assessment.delete({ where: { id: assessmentId } });
  redirect("/staff/assessments");
}

