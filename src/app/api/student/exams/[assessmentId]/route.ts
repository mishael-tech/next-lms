import { z } from "zod";
import { prisma } from "@/server/db";
import { requireApiRole } from "@/server/auth/api-guard";
import { jsonError, jsonOk } from "@/server/http/response";
import { hasApprovedPaymentForTerm } from "@/server/payments/status";
import { AppError } from "@/server/http/errors";

export const runtime = "nodejs";

function shuffle<T>(arr: T[]) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export async function GET(_: Request, ctx: { params: Promise<{ assessmentId: string }> }) {
  try {
    const session = await requireApiRole("STUDENT");
    const { assessmentId } = await ctx.params;

    const student = await prisma.studentProfile.findUnique({ where: { userId: session.userId }, select: { id: true } });
    if (!student) throw new AppError({ status: 400, code: "STUDENT_PROFILE_MISSING", message: "Student profile missing." });

    const assessment = await prisma.assessment.findUnique({
      where: { id: assessmentId },
      select: {
        id: true,
        type: true,
        title: true,
        description: true,
        termId: true,
        durationMinutes: true,
        startsAt: true,
        endsAt: true,
        shuffleQuestions: true,
        isPublished: true,
        subject: { select: { code: true, name: true } },
        questions: {
          orderBy: { position: "asc" },
          select: {
            id: true,
            prompt: true,
            points: true,
            position: true,
            options: { orderBy: { position: "asc" }, select: { id: true, text: true, position: true } },
          },
        },
      },
    });
    if (!assessment || !assessment.isPublished) throw new AppError({ status: 404, code: "NOT_FOUND", message: "Assessment not found." });
    if (assessment.type === "ASSIGNMENT") throw new AppError({ status: 400, code: "NOT_ONLINE", message: "This assessment is not an online test/exam." });

    const hasPaid = await hasApprovedPaymentForTerm({ studentId: student.id, termId: assessment.termId });
    if (!hasPaid) throw new AppError({ status: 402, code: "FEES_UNPAID", message: "Fees not approved for this term." });

    const now = new Date();
    if (assessment.startsAt && now < assessment.startsAt) {
      throw new AppError({ status: 400, code: "NOT_STARTED", message: "This assessment has not started yet." });
    }
    if (assessment.endsAt && now > assessment.endsAt) {
      throw new AppError({ status: 400, code: "ENDED", message: "This assessment has ended." });
    }
    if (!assessment.durationMinutes) {
      throw new AppError({ status: 400, code: "NO_DURATION", message: "No duration configured for this assessment." });
    }

    const timeLimitSec = assessment.durationMinutes * 60;
    const attempt = await prisma.attempt.upsert({
      where: { assessmentId_studentId: { assessmentId: assessment.id, studentId: student.id } },
      create: { assessmentId: assessment.id, studentId: student.id, timeLimitSec },
      update: {},
      select: { id: true, startedAt: true, submittedAt: true, timeLimitSec: true, tabSwitches: true, score: true },
    });

    const elapsed = Math.floor((Date.now() - new Date(attempt.startedAt).getTime()) / 1000);
    const remainingSec = Math.max(0, attempt.timeLimitSec - elapsed);

    const questions = assessment.shuffleQuestions ? shuffle(assessment.questions) : assessment.questions;

    return jsonOk({
      assessment: {
        id: assessment.id,
        title: assessment.title,
        description: assessment.description,
        type: assessment.type,
        subject: assessment.subject,
      },
      attempt: { ...attempt, remainingSec },
      questions,
    });
  } catch (err) {
    return jsonError(err);
  }
}

const submitSchema = z.object({
  answers: z.record(z.string(), z.string().nullable()),
  tabSwitches: z.number().int().min(0).optional(),
});

export async function POST(req: Request, ctx: { params: Promise<{ assessmentId: string }> }) {
  try {
    const session = await requireApiRole("STUDENT");
    const { assessmentId } = await ctx.params;
    const body = await req.json();
    const parsed = submitSchema.safeParse(body);
    if (!parsed.success) throw new AppError({ status: 400, code: "VALIDATION_ERROR", message: "Invalid submission." });

    const student = await prisma.studentProfile.findUnique({ where: { userId: session.userId }, select: { id: true } });
    if (!student) throw new AppError({ status: 400, code: "STUDENT_PROFILE_MISSING", message: "Student profile missing." });

    const attempt = await prisma.attempt.findUnique({
      where: { assessmentId_studentId: { assessmentId, studentId: student.id } },
      select: { id: true, startedAt: true, submittedAt: true, timeLimitSec: true },
    });
    if (!attempt) throw new AppError({ status: 400, code: "NO_ATTEMPT", message: "Attempt not started." });
    if (attempt.submittedAt) throw new AppError({ status: 400, code: "ALREADY_SUBMITTED", message: "Already submitted." });

    const elapsed = Math.floor((Date.now() - new Date(attempt.startedAt).getTime()) / 1000);
    if (elapsed > attempt.timeLimitSec + 5) {
      // allow small clock drift
      throw new AppError({ status: 400, code: "TIMEOUT", message: "Time is up." });
    }

    const assessment = await prisma.assessment.findUnique({
      where: { id: assessmentId },
      select: { id: true, termId: true, questions: { select: { id: true, points: true, options: { select: { id: true, isCorrect: true } } } } },
    });
    if (!assessment) throw new AppError({ status: 404, code: "NOT_FOUND", message: "Assessment not found." });

    const hasPaid = await hasApprovedPaymentForTerm({ studentId: student.id, termId: assessment.termId });
    if (!hasPaid) throw new AppError({ status: 402, code: "FEES_UNPAID", message: "Fees not approved for this term." });

    const correctByQuestion = new Map<string, Set<string>>();
    for (const q of assessment.questions) {
      correctByQuestion.set(
        q.id,
        new Set(q.options.filter((o) => o.isCorrect).map((o) => o.id)),
      );
    }

    let score = 0;
    const answersToCreate: { questionId: string; optionId: string | null; isCorrect: boolean }[] = [];

    for (const q of assessment.questions) {
      const picked = parsed.data.answers[q.id] ?? null;
      const correctSet = correctByQuestion.get(q.id) ?? new Set<string>();
      const isCorrect = picked ? correctSet.has(picked) : false;
      if (isCorrect) score += q.points;
      answersToCreate.push({ questionId: q.id, optionId: picked, isCorrect });
    }

    await prisma.$transaction(async (tx) => {
      await tx.answer.deleteMany({ where: { attemptId: attempt.id } });
      await tx.answer.createMany({
        data: answersToCreate.map((a) => ({
          attemptId: attempt.id,
          questionId: a.questionId,
          optionId: a.optionId,
          isCorrect: a.isCorrect,
        })),
      });

      await tx.attempt.update({
        where: { id: attempt.id },
        data: {
          submittedAt: new Date(),
          score,
          tabSwitches: parsed.data.tabSwitches ?? undefined,
        },
      });
    });

    return jsonOk({ score });
  } catch (err) {
    return jsonError(err);
  }
}

