import Link from "next/link";
import { requireRole } from "@/server/auth/require";
import { getActiveTerm } from "@/server/academics/activeTerm";
import { prisma } from "@/server/db";
import { hasApprovedPaymentForTerm } from "@/server/payments/status";

export default async function StudentExamsPage() {
  const session = await requireRole("STUDENT");
  const term = await getActiveTerm();
  if (!term) return <div className="rounded-2xl border bg-white p-5">No active term configured.</div>;

  const student = await prisma.studentProfile.findUnique({
    where: { userId: session.userId },
    select: { id: true },
  });
  if (!student) return <div className="rounded-2xl border bg-white p-5">Student profile missing.</div>;

  const hasPaid = await hasApprovedPaymentForTerm({ studentId: student.id, termId: term.id });
  if (!hasPaid) {
    return (
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5">
        <div className="text-sm font-semibold text-amber-900">Exams locked</div>
        <p className="mt-1 text-sm text-amber-900/80">Pay and get approval for this term to access online tests/exams.</p>
      </div>
    );
  }

  const enrollment = await prisma.enrollment.findFirst({
    where: { studentId: student.id, termId: term.id },
    select: { classroomId: true },
  });

  const assessments = enrollment
    ? await prisma.assessment.findMany({
        where: {
          termId: term.id,
          classroomId: enrollment.classroomId,
          isPublished: true,
          type: { in: ["TEST", "EXAM"] },
        },
        orderBy: [{ startsAt: "asc" }, { createdAt: "desc" }],
        select: {
          id: true,
          type: true,
          title: true,
          startsAt: true,
          endsAt: true,
          durationMinutes: true,
          subject: { select: { code: true, name: true } },
        },
      })
    : [];

  return (
    <section className="rounded-2xl border bg-white p-5">
      <h2 className="text-sm font-semibold text-zinc-900">Online tests & exams</h2>
      <p className="mt-1 text-sm text-zinc-600">Active term: {term.academicSession.name} • {term.name}</p>

      <div className="mt-4 space-y-3">
        {assessments.length ? (
          assessments.map((a) => (
            <div key={a.id} className="flex flex-col gap-2 rounded-xl border p-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="text-sm font-semibold text-zinc-900">
                  {a.title} <span className="ml-2 rounded-md bg-zinc-100 px-2 py-0.5 text-xs font-medium text-zinc-700">{a.type}</span>
                </div>
                <div className="mt-1 text-xs text-zinc-600">
                  {a.subject.name} ({a.subject.code}) • {a.durationMinutes ? `${a.durationMinutes} min` : "No timer set"}
                </div>
              </div>
              <Link className="rounded-lg bg-zinc-900 px-3 py-2 text-sm font-medium text-white hover:bg-zinc-800" href={`/student/exams/${a.id}`}>
                Open
              </Link>
            </div>
          ))
        ) : (
          <div className="rounded-xl border bg-zinc-50 p-4 text-sm text-zinc-700">No published exams/tests found.</div>
        )}
      </div>
    </section>
  );
}

