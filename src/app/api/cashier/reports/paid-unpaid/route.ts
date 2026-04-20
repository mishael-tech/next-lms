import { z } from "zod";
import { prisma } from "@/server/db";
import { requireApiRole } from "@/server/auth/api-guard";
import { jsonError, jsonOk } from "@/server/http/response";
import { getActiveTerm } from "@/server/academics/activeTerm";
import { AppError } from "@/server/http/errors";

export const runtime = "nodejs";

const querySchema = z.object({
  termId: z.string().optional(),
  status: z.enum(["PAID", "UNPAID"]),
});

export async function GET(req: Request) {
  try {
    await requireApiRole("CASHIER");
    const url = new URL(req.url);
    const parsed = querySchema.parse({
      termId: url.searchParams.get("termId") ?? undefined,
      status: url.searchParams.get("status") ?? undefined,
    });

    const term = parsed.termId
      ? await prisma.term.findUnique({ where: { id: parsed.termId }, select: { id: true } })
      : await getActiveTerm();
    if (!term) throw new AppError({ status: 400, code: "NO_TERM", message: "No term selected (and no active term configured)." });

    const enrollments = await prisma.enrollment.findMany({
      where: { termId: term.id },
      select: {
        studentId: true,
        classroom: { select: { name: true } },
        student: { select: { admissionNo: true, firstName: true, lastName: true } },
      },
    });

    const paid = await prisma.payment.groupBy({
      by: ["studentId"],
      where: { termId: term.id, status: "APPROVED" },
      _max: { createdAt: true },
    });
    const paidSet = new Set(paid.map((p) => p.studentId));

    const items = enrollments
      .filter((e) => (parsed.status === "PAID" ? paidSet.has(e.studentId) : !paidSet.has(e.studentId)))
      .map((e) => ({
        admissionNo: e.student.admissionNo,
        firstName: e.student.firstName,
        lastName: e.student.lastName,
        classroomName: e.classroom.name,
        paid: paidSet.has(e.studentId),
      }))
      .sort((a, b) => a.admissionNo.localeCompare(b.admissionNo));

    return jsonOk({ termId: term.id, items });
  } catch (err) {
    return jsonError(err);
  }
}

