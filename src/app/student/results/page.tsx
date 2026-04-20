import { requireRole } from "@/server/auth/require";
import { getActiveTerm } from "@/server/academics/activeTerm";
import { prisma } from "@/server/db";
import { hasApprovedPaymentForTerm } from "@/server/payments/status";

export default async function StudentResultsPage() {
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
        <div className="text-sm font-semibold text-amber-900">Results locked</div>
        <p className="mt-1 text-sm text-amber-900/80">Pay and get approval for this term to view results.</p>
      </div>
    );
  }

  const results = await prisma.result.findMany({
    where: { studentId: student.id, termId: term.id },
    orderBy: [{ subject: { name: "asc" } }],
    select: {
      id: true,
      subject: { select: { code: true, name: true } },
      assignmentScore: true,
      testScore: true,
      examScore: true,
      totalScore: true,
      grade: true,
    },
  });

  return (
    <section className="rounded-2xl border bg-white p-5">
      <h2 className="text-sm font-semibold text-zinc-900">Results</h2>
      <p className="mt-1 text-sm text-zinc-600">Active term: {term.academicSession.name} • {term.name}</p>

      <div className="mt-4 overflow-x-auto">
        <table className="min-w-full text-left text-sm">
          <thead className="border-b text-xs text-zinc-600">
            <tr>
              <th className="py-2 pr-4">Subject</th>
              <th className="py-2 pr-4">CA (30)</th>
              <th className="py-2 pr-4">Exam (70)</th>
              <th className="py-2 pr-4">Total</th>
              <th className="py-2 pr-4">Grade</th>
            </tr>
          </thead>
          <tbody>
            {results.map((r) => (
              <tr key={r.id} className="border-b last:border-0">
                <td className="py-3 pr-4">
                  <div className="font-medium text-zinc-900">{r.subject.name}</div>
                  <div className="text-xs text-zinc-500">{r.subject.code}</div>
                </td>
                <td className="py-3 pr-4">{r.assignmentScore + r.testScore}</td>
                <td className="py-3 pr-4">{r.examScore}</td>
                <td className="py-3 pr-4 font-semibold">{r.totalScore}</td>
                <td className="py-3 pr-4">{r.grade}</td>
              </tr>
            ))}
            {!results.length ? (
              <tr>
                <td className="py-4 text-zinc-600" colSpan={5}>
                  No results found.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </section>
  );
}

