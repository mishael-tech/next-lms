import { requireRole } from "@/server/auth/require";
import { prisma } from "@/server/db";
import { getActiveTerm } from "@/server/academics/activeTerm";

export async function PaymentHistory() {
  const session = await requireRole("STUDENT");
  const term = await getActiveTerm();

  const student = await prisma.studentProfile.findUnique({ where: { userId: session.userId }, select: { id: true } });
  if (!student) {
    return <section className="rounded-2xl border bg-white p-5">Student profile missing.</section>;
  }

  const payments = term
    ? await prisma.payment.findMany({
        where: { studentId: student.id, termId: term.id },
        orderBy: { createdAt: "desc" },
        take: 20,
        select: { id: true, status: true, amount: true, reference: true, proofUrl: true, createdAt: true, reviewedAt: true },
      })
    : [];

  return (
    <section className="rounded-2xl border bg-white p-5">
      <h2 className="text-sm font-semibold text-zinc-900">History</h2>
      <p className="mt-1 text-sm text-zinc-600">{term ? "Active term payments (latest 20)." : "No active term configured."}</p>

      <div className="mt-4 space-y-3">
        {payments.length ? (
          payments.map((p) => (
            <div key={p.id} className="flex flex-col gap-3 rounded-xl border p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <div className="text-sm font-semibold text-zinc-900">
                  ₦{p.amount.toLocaleString()} • <span className="font-mono text-xs">{p.reference}</span>
                </div>
                <div className="mt-1 text-xs text-zinc-600">
                  Status: <span className="font-medium">{p.status}</span> • Submitted{" "}
                  {new Date(p.createdAt).toLocaleString()}
                  {p.reviewedAt ? ` • Reviewed ${new Date(p.reviewedAt).toLocaleString()}` : ""}
                </div>
              </div>

              {p.proofUrl ? (
                <a className="shrink-0 text-sm font-medium text-zinc-900 underline underline-offset-4" href={p.proofUrl} target="_blank" rel="noreferrer">
                  View proof
                </a>
              ) : null}
            </div>
          ))
        ) : (
          <div className="rounded-xl border bg-zinc-50 p-4 text-sm text-zinc-700">No payments found for this term.</div>
        )}
      </div>
    </section>
  );
}

