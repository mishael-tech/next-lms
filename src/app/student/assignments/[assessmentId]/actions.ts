"use server";

import { z } from "zod";
import { redirect } from "next/navigation";
import { requireRole } from "@/server/auth/require";
import { prisma } from "@/server/db";
import { getActiveTerm } from "@/server/academics/activeTerm";
import { hasApprovedPaymentForTerm } from "@/server/payments/status";
import { saveUpload } from "@/server/uploads/save";

export type SubmissionState = { error?: string };

const schema = z.object({
  contentText: z.string().max(5000).optional(),
});

export async function submitAssignmentAction(
  assessmentId: string,
  _: SubmissionState,
  formData: FormData,
): Promise<SubmissionState> {
  const session = await requireRole("STUDENT");
  const term = await getActiveTerm();
  if (!term) return { error: "No active term configured." };

  const student = await prisma.studentProfile.findUnique({ where: { userId: session.userId }, select: { id: true } });
  if (!student) return { error: "Student profile missing." };

  const hasPaid = await hasApprovedPaymentForTerm({ studentId: student.id, termId: term.id });
  if (!hasPaid) return { error: "Fees not approved for this term." };

  const assessment = await prisma.assessment.findUnique({
    where: { id: assessmentId },
    select: { id: true, type: true, isPublished: true, termId: true },
  });
  if (!assessment || assessment.type !== "ASSIGNMENT" || !assessment.isPublished) return { error: "Assignment not found." };
  if (assessment.termId !== term.id) return { error: "This assignment is not in the active term." };

  const parsed = schema.safeParse({ contentText: (formData.get("contentText") as string) || undefined });
  if (!parsed.success) return { error: "Invalid submission." };

  const file = formData.get("file");
  let fileUrl: string | null = null;
  if (file instanceof File && file.size > 0) {
    const saved = await saveUpload(file).catch(() => null);
    if (!saved) return { error: "Could not save upload. Please try again." };
    fileUrl = saved.urlPath;
  }

  if (!parsed.data.contentText && !fileUrl) return { error: "Provide text or upload a file." };

  await prisma.submission.upsert({
    where: { assessmentId_studentId: { assessmentId, studentId: student.id } },
    create: {
      assessmentId,
      studentId: student.id,
      termId: term.id,
      contentText: parsed.data.contentText ?? null,
      fileUrl,
    },
    update: {
      contentText: parsed.data.contentText ?? null,
      fileUrl: fileUrl ?? undefined,
      submittedAt: new Date(),
      // reset grading when re-submitting
      gradedAt: null,
      gradedById: null,
      score: null,
      feedback: null,
    },
  });

  redirect(`/student/assignments/${assessmentId}`);
}

