"use server";

import { z } from "zod";
import { redirect } from "next/navigation";
import { requireRole } from "@/server/auth/require";
import { prisma } from "@/server/db";
import { AppError } from "@/server/http/errors";

async function assertOwnership(params: { userId: string; assessmentId: string }) {
  const staff = await prisma.staffProfile.findUnique({ where: { userId: params.userId }, select: { id: true } });
  if (!staff) throw new AppError({ status: 400, code: "STAFF_PROFILE_MISSING", message: "Staff profile missing." });
  const assessment = await prisma.assessment.findUnique({
    where: { id: params.assessmentId },
    select: { id: true, createdById: true, type: true },
  });
  if (!assessment) throw new AppError({ status: 404, code: "NOT_FOUND", message: "Assessment not found." });
  if (assessment.createdById !== staff.id) throw new AppError({ status: 403, code: "FORBIDDEN", message: "Forbidden." });
  if (assessment.type === "ASSIGNMENT") throw new AppError({ status: 400, code: "INVALID", message: "Assignments do not use questions." });
  return assessment;
}

const addSchema = z.object({
  prompt: z.string().min(3),
  points: z.coerce.number().int().min(1).max(10),
  correctIndex: z.coerce.number().int().min(1).max(4),
  o1: z.string().min(1),
  o2: z.string().min(1),
  o3: z.string().min(1),
  o4: z.string().min(1),
});

export async function addQuestionAction(assessmentId: string, formData: FormData) {
  const session = await requireRole("STAFF");
  await assertOwnership({ userId: session.userId, assessmentId });

  const parsed = addSchema.safeParse({
    prompt: formData.get("prompt"),
    points: formData.get("points"),
    correctIndex: formData.get("correctIndex"),
    o1: formData.get("o1"),
    o2: formData.get("o2"),
    o3: formData.get("o3"),
    o4: formData.get("o4"),
  });
  if (!parsed.success) throw new AppError({ status: 400, code: "VALIDATION_ERROR", message: "Invalid question form." });

  const position = (await prisma.question.count({ where: { assessmentId } })) + 1;
  const correct = parsed.data.correctIndex;
  const opts = [parsed.data.o1, parsed.data.o2, parsed.data.o3, parsed.data.o4];

  await prisma.question.create({
    data: {
      assessmentId,
      prompt: parsed.data.prompt,
      points: parsed.data.points,
      position,
      options: {
        create: opts.map((text, idx) => ({
          text,
          position: idx + 1,
          isCorrect: idx + 1 === correct,
        })),
      },
    },
  });

  redirect(`/staff/assessments/${assessmentId}/questions`);
}

export async function deleteQuestionAction(assessmentId: string, questionId: string) {
  const session = await requireRole("STAFF");
  await assertOwnership({ userId: session.userId, assessmentId });

  await prisma.question.delete({ where: { id: questionId } });
  redirect(`/staff/assessments/${assessmentId}/questions`);
}

export async function publishToggleFromQuestionsAction(assessmentId: string) {
  const session = await requireRole("STAFF");
  await assertOwnership({ userId: session.userId, assessmentId });

  const current = await prisma.assessment.findUnique({
    where: { id: assessmentId },
    select: { isPublished: true, _count: { select: { questions: true } } },
  });
  if (!current) throw new AppError({ status: 404, code: "NOT_FOUND", message: "Assessment not found." });
  if (!current.isPublished && current._count.questions === 0) {
    throw new AppError({ status: 400, code: "NO_QUESTIONS", message: "Add at least one question before publishing." });
  }
  await prisma.assessment.update({ where: { id: assessmentId }, data: { isPublished: !current.isPublished } });
  redirect(`/staff/assessments/${assessmentId}/questions`);
}

