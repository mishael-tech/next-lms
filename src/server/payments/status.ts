import { prisma } from "@/server/db";

export async function getStudentPaymentForTerm(params: { studentId: string; termId: string }) {
  return await prisma.payment.findFirst({
    where: { studentId: params.studentId, termId: params.termId },
    orderBy: { createdAt: "desc" },
    select: { id: true, status: true, amount: true, reference: true, proofUrl: true, createdAt: true, reviewedAt: true },
  });
}

export async function hasApprovedPaymentForTerm(params: { studentId: string; termId: string }) {
  const count = await prisma.payment.count({
    where: { studentId: params.studentId, termId: params.termId, status: "APPROVED" },
  });
  return count > 0;
}

