import { z } from "zod";
import { prisma } from "@/server/db";
import { requireApiRole } from "@/server/auth/api-guard";
import { jsonError, jsonOk } from "@/server/http/response";
import { getActiveTerm } from "@/server/academics/activeTerm";
import { AppError } from "@/server/http/errors";

export const runtime = "nodejs";

const querySchema = z.object({
  termId: z.string().optional(),
});

export async function GET(req: Request) {
  try {
    await requireApiRole("CASHIER");
    const url = new URL(req.url);
    const parsed = querySchema.parse({ termId: url.searchParams.get("termId") ?? undefined });

    const term = parsed.termId
      ? await prisma.term.findUnique({ where: { id: parsed.termId }, select: { id: true, feeAmount: true } })
      : await getActiveTerm();
    if (!term) throw new AppError({ status: 400, code: "NO_TERM", message: "No term selected (and no active term configured)." });

    const [totalStudents, paidStudents, pendingPayments, rejectedPayments] = await Promise.all([
      prisma.enrollment.count({ where: { termId: term.id } }),
      prisma.payment.groupBy({
        by: ["studentId"],
        where: { termId: term.id, status: "APPROVED" },
        _count: { studentId: true },
      }),
      prisma.payment.count({ where: { termId: term.id, status: "PENDING" } }),
      prisma.payment.count({ where: { termId: term.id, status: "REJECTED" } }),
    ]);

    const paidCount = paidStudents.length;
    const unpaidCount = Math.max(0, totalStudents - paidCount);

    return jsonOk({
      termId: term.id,
      feeAmount: term.feeAmount,
      totalStudents,
      paidCount,
      unpaidCount,
      pendingPayments,
      rejectedPayments,
    });
  } catch (err) {
    return jsonError(err);
  }
}

