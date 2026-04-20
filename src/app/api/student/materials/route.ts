import { prisma } from "@/server/db";
import { requireApiRole } from "@/server/auth/api-guard";
import { jsonError, jsonOk } from "@/server/http/response";
import { getActiveTerm } from "@/server/academics/activeTerm";
import { hasApprovedPaymentForTerm } from "@/server/payments/status";
import { AppError } from "@/server/http/errors";

export const runtime = "nodejs";

export async function GET() {
  try {
    const session = await requireApiRole("STUDENT");
    const term = await getActiveTerm();
    if (!term) return jsonOk({ items: [] });

    const student = await prisma.studentProfile.findUnique({ where: { userId: session.userId }, select: { id: true } });
    if (!student) throw new AppError({ status: 400, code: "STUDENT_PROFILE_MISSING", message: "Student profile missing." });

    const hasPaid = await hasApprovedPaymentForTerm({ studentId: student.id, termId: term.id });
    if (!hasPaid) throw new AppError({ status: 402, code: "FEES_UNPAID", message: "Fees not approved for this term." });

    const enrollment = await prisma.enrollment.findFirst({ where: { studentId: student.id, termId: term.id }, select: { classroomId: true } });
    if (!enrollment) return jsonOk({ items: [] });

    const mats = await prisma.studyMaterial.findMany({
      where: { termId: term.id, classroomId: enrollment.classroomId },
      orderBy: { createdAt: "desc" },
      take: 50,
      select: { id: true, title: true, description: true, fileUrl: true, createdAt: true, subject: { select: { code: true, name: true } } },
    });

    return jsonOk({ items: mats });
  } catch (err) {
    return jsonError(err);
  }
}

