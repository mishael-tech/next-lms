import { z } from "zod";
import { prisma } from "@/server/db";
import { requireApiRole } from "@/server/auth/api-guard";
import { AppError } from "@/server/http/errors";
import { NextResponse } from "next/server";

export const runtime = "nodejs";

const querySchema = z.object({
  termId: z.string().optional(),
  status: z.enum(["PAID", "UNPAID"]),
});

function csvEscape(v: string) {
  const s = v.replace(/"/g, '""');
  return `"${s}"`;
}

export async function GET(req: Request) {
  const session = await requireApiRole("CASHIER");
  const url = new URL(req.url);
  const parsed = querySchema.safeParse({
    termId: url.searchParams.get("termId") ?? undefined,
    status: url.searchParams.get("status") ?? undefined,
  });
  if (!parsed.success) throw new AppError({ status: 400, code: "VALIDATION_ERROR", message: "Invalid export parameters." });

  const term = parsed.data.termId
    ? await prisma.term.findUnique({
        where: { id: parsed.data.termId },
        select: { id: true, name: true, academicSession: { select: { name: true } } },
      })
    : await prisma.term.findFirst({
        where: { isActive: true },
        select: { id: true, name: true, academicSession: { select: { name: true } } },
      });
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
  });
  const paidSet = new Set(paid.map((p) => p.studentId));

  const rows = enrollments
    .filter((e) => (parsed.data.status === "PAID" ? paidSet.has(e.studentId) : !paidSet.has(e.studentId)))
    .map((e) => ({
      admissionNo: e.student.admissionNo,
      firstName: e.student.firstName,
      lastName: e.student.lastName,
      classroom: e.classroom.name,
      paid: paidSet.has(e.studentId) ? "YES" : "NO",
    }))
    .sort((a, b) => a.admissionNo.localeCompare(b.admissionNo));

  const header = ["admissionNo", "firstName", "lastName", "classroom", "paid"];
  const body = rows
    .map((r) =>
      [r.admissionNo, r.firstName, r.lastName, r.classroom, r.paid].map((v) => csvEscape(String(v))).join(","),
    )
    .join("\n");

  const csv = `${header.join(",")}\n${body}\n`;
  const filename = `fees-${term.academicSession.name}-${term.name}-${parsed.data.status.toLowerCase()}.csv`.replace(/\s+/g, "_");

  return new NextResponse(csv, {
    status: 200,
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="${filename}"`,
      "x-generated-by": "next-lms",
      "x-actor": session.userId,
    },
  });
}

