import Link from "next/link";
import { requireRole } from "@/server/auth/require";
import { prisma } from "@/server/db";
import { getActiveTerm } from "@/server/academics/activeTerm";
import { hasApprovedPaymentForTerm } from "@/server/payments/status";

export default async function StudentAssignmentsPage() {
  const session = await requireRole("STUDENT");
  const term = await getActiveTerm();
  if (!term) return <div className="rounded-2xl border bg-white p-5">No active term configured.</div>;

  const student = await prisma.studentProfile.findUnique({ where: { userId: session.userId }, select: { id: true } });
  if (!student) return <div className="rounded-2xl border bg-white p-5">Student profile missing.</div>;

  const hasPaid = await hasApprovedPaymentForTerm({ studentId: student.id, termId: term.id });
  if (!hasPaid) {
    return (
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5">
        <div className="text-sm font-semibold text-amber-900">Assignments locked</div>
        <p className="mt-1 text-sm text-amber-900/80">Pay and get approval for this term to access materials and assignments.</p>
      </div>
    );
  }

  const enrollment = await prisma.enrollment.findFirst({ where: { studentId: student.id, termId: term.id }, select: { classroomId: true } });

  const assignments = enrollment
    ? await prisma.assessment.findMany({
        where: { termId: term.id, classroomId: enrollment.classroomId, type: "ASSIGNMENT", isPublished: true },
        orderBy: { createdAt: "desc" },
        take: 50,
        select: { id: true, title: true, description: true, subject: { select: { code: true, name: true } } },
      })
    : [];

  const submissions = await prisma.submission.findMany({
    where: { studentId: student.id, termId: term.id },
    select: { assessmentId: true, gradedAt: true, score: true },
  });
  const byAssessment = new Map(submissions.map((s) => [s.assessmentId, s]));

  return (
    <section className="rounded-2xl border bg-white p-5">
      <h2 className="text-sm font-semibold text-zinc-900">Assignments</h2>
      <p className="mt-1 text-sm text-zinc-600">Submit your assignments for grading.</p>

      <div className="mt-4 space-y-3">
        {assignments.length ? (
          assignments.map((a) => {
            const s = byAssessment.get(a.id);
            return (
              <div key={a.id} className="rounded-xl border p-4">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <div className="text-sm font-semibold text-zinc-900">{a.title}</div>
                    <div className="mt-1 text-xs text-zinc-600">
                      {a.subject.name} ({a.subject.code})
                    </div>
                    {a.description ? <p className="mt-2 text-sm text-zinc-700">{a.description}</p> : null}
                    {s ? (
                      <div className="mt-2 text-xs text-zinc-600">
                        Submitted • {s.gradedAt ? `Graded (${s.score ?? "—"})` : "Pending grading"}
                      </div>
                    ) : (
                      <div className="mt-2 text-xs text-zinc-600">Not submitted yet</div>
                    )}
                  </div>
                  <Link className="h-9 rounded-lg bg-zinc-900 px-3 py-2 text-sm font-medium text-white hover:bg-zinc-800" href={`/student/assignments/${a.id}`}>
                    {s ? "View" : "Submit"}
                  </Link>
                </div>
              </div>
            );
          })
        ) : (
          <div className="rounded-xl border bg-zinc-50 p-4 text-sm text-zinc-700">No assignments found.</div>
        )}
      </div>
    </section>
  );
}

