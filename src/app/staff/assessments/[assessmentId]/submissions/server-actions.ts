"use server";

import { z } from "zod";
import { redirect } from "next/navigation";
import { requireRole } from "@/server/auth/require";
import { prisma } from "@/server/db";
import { AppError } from "@/server/http/errors";
import { validateAndComputeScores } from "@/server/academics/grading";

const schema = z.object({
  score: z.coerce.number().int().min(0).max(30),
  feedback: z.string().max(2000).optional(),
});

export async function gradeSubmissionAction(assessmentId: string, submissionId: string, formData: FormData) {
  const session = await requireRole("STAFF");
  const staff = await prisma.staffProfile.findUnique({ where: { userId: session.userId }, select: { id: true } });
  if (!staff) throw new AppError({ status: 400, code: "STAFF_PROFILE_MISSING", message: "Staff profile missing." });

  const assessment = await prisma.assessment.findUnique({
    where: { id: assessmentId },
    select: { id: true, type: true, createdById: true, termId: true, subjectId: true },
  });
  if (!assessment || assessment.createdById !== staff.id) throw new AppError({ status: 404, code: "NOT_FOUND", message: "Assessment not found." });
  if (assessment.type !== "ASSIGNMENT") throw new AppError({ status: 400, code: "INVALID", message: "Not an assignment." });

  const parsed = schema.safeParse({
    score: formData.get("score"),
    feedback: (formData.get("feedback") as string) || undefined,
  });
  if (!parsed.success) throw new AppError({ status: 400, code: "VALIDATION_ERROR", message: "Invalid grading values." });

  const submission = await prisma.submission.findUnique({
    where: { id: submissionId },
    select: {
      id: true,
      assessmentId: true,
      studentId: true,
      termId: true,
      student: { select: { userId: true } },
    },
  });
  if (!submission || submission.assessmentId !== assessment.id) throw new AppError({ status: 404, code: "NOT_FOUND", message: "Submission not found." });

  // Update submission + result (assignment component) transactionally
  await prisma.$transaction(async (tx) => {
    await tx.submission.update({
      where: { id: submission.id },
      data: {
        gradedAt: new Date(),
        gradedById: staff.id,
        score: parsed.data.score,
        feedback: parsed.data.feedback ?? null,
      },
    });

    const enrollment = await tx.enrollment.findFirst({
      where: { studentId: submission.studentId, termId: assessment.termId },
      select: { classroomId: true },
    });
    if (!enrollment) throw new AppError({ status: 400, code: "NOT_ENROLLED", message: "Student not enrolled for this term." });

    const existing = await tx.result.findUnique({
      where: { studentId_subjectId_termId: { studentId: submission.studentId, subjectId: assessment.subjectId, termId: assessment.termId } },
      select: { assignmentScore: true, testScore: true, examScore: true },
    });

    const computed = validateAndComputeScores({
      assignment: parsed.data.score,
      test: existing?.testScore ?? 0,
      exam: existing?.examScore ?? 0,
    });

    await tx.result.upsert({
      where: { studentId_subjectId_termId: { studentId: submission.studentId, subjectId: assessment.subjectId, termId: assessment.termId } },
      create: {
        studentId: submission.studentId,
        subjectId: assessment.subjectId,
        termId: assessment.termId,
        classroomId: enrollment.classroomId,
        assignmentScore: computed.assignment,
        testScore: computed.test,
        examScore: computed.exam,
        totalScore: computed.total,
        grade: computed.grade,
        updatedById: session.userId,
      },
      update: {
        classroomId: enrollment.classroomId,
        assignmentScore: computed.assignment,
        totalScore: computed.total,
        grade: computed.grade,
        updatedById: session.userId,
      },
    });

    await tx.notification.create({
      data: { userId: submission.student.userId, title: "Assignment graded", body: "Your assignment has been graded." },
    });
  });

  redirect(`/staff/assessments/${assessmentId}/submissions`);
}

