import Link from "next/link";
import { requireRole } from "@/server/auth/require";
import { getActiveTerm } from "@/server/academics/activeTerm";
import { getStudentByUserId, listStudentSubjectsForTerm } from "@/server/academics/student";
import { getStudentPaymentForTerm, hasApprovedPaymentForTerm } from "@/server/payments/status";

export default async function StudentOverviewPage() {
  const session = await requireRole("STUDENT");
  const student = await getStudentByUserId(session.userId);
  const term = await getActiveTerm();

  if (!student) {
    return <div className="rounded-xl border bg-white p-4">Student profile missing.</div>;
  }

  const payment =
    term ? await getStudentPaymentForTerm({ studentId: student.id, termId: term.id }) : null;
  const hasPaid = term ? await hasApprovedPaymentForTerm({ studentId: student.id, termId: term.id }) : false;
  const subjects = term ? await listStudentSubjectsForTerm({ studentId: student.id, termId: term.id }) : [];

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border bg-white p-5">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="text-sm text-zinc-600">Welcome</div>
            <div className="text-xl font-semibold tracking-tight">
              {student.firstName} {student.lastName}{" "}
              <span className="text-sm font-medium text-zinc-500">({student.admissionNo})</span>
            </div>
            <div className="mt-1 text-sm text-zinc-600">
              Class: {student.classroom ? `${student.classroom.name} (${student.classroom.level})` : "Not assigned"}
            </div>
          </div>
          <div className="rounded-xl border bg-zinc-50 px-4 py-3">
            <div className="text-xs font-medium text-zinc-600">Active term</div>
            <div className="text-sm font-semibold text-zinc-900">
              {term ? `${term.academicSession.name} • ${term.name}` : "Not set"}
            </div>
            <div className="mt-1 text-xs text-zinc-600">
              Fees: {term ? `₦${term.feeAmount.toLocaleString()}` : "—"}
            </div>
          </div>
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border bg-white p-5">
          <div className="text-sm font-semibold text-zinc-900">Payment status</div>
          <div className="mt-2 text-sm text-zinc-700">
            {term ? (
              <>
                {payment ? (
                  <>
                    <div>
                      Latest: <span className="font-medium">{payment.status}</span> • Ref{" "}
                      <span className="font-mono text-xs">{payment.reference}</span>
                    </div>
                    <div className="mt-1 text-xs text-zinc-500">Amount: ₦{payment.amount.toLocaleString()}</div>
                  </>
                ) : (
                  <div>No payment submitted yet for this term.</div>
                )}
              </>
            ) : (
              <div>No active term configured.</div>
            )}
          </div>
          <div className="mt-4 flex gap-2">
            <Link className="rounded-lg border px-3 py-2 text-sm hover:bg-zinc-50" href="/student/payments">
              Go to payments
            </Link>
            {!hasPaid ? (
              <span className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">
                Restricted until fees are approved
              </span>
            ) : (
              <span className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-900">Access unlocked</span>
            )}
          </div>
        </div>

        <div className="rounded-2xl border bg-white p-5">
          <div className="text-sm font-semibold text-zinc-900">Subjects</div>
          <div className="mt-2">
            {subjects.length ? (
              <ul className="grid gap-2 sm:grid-cols-2">
                {subjects.map((s) => (
                  <li key={s.id} className="rounded-xl border bg-zinc-50 px-3 py-2">
                    <div className="text-xs font-medium text-zinc-500">{s.code}</div>
                    <div className="text-sm font-semibold text-zinc-900">{s.name}</div>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="text-sm text-zinc-700">No subjects found (check class assignments).</div>
            )}
          </div>
        </div>
      </section>

      {!hasPaid ? (
        <section className="rounded-2xl border border-amber-200 bg-amber-50 p-5">
          <div className="text-sm font-semibold text-amber-900">Restricted content</div>
          <p className="mt-1 text-sm text-amber-900/80">
            Exams, results, and materials are locked until your term fees are approved.
          </p>
        </section>
      ) : null}
    </div>
  );
}

