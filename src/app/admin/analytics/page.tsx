import { requireRole } from "@/server/auth/require";
import { prisma } from "@/server/db";
import { getActiveTerm } from "@/server/academics/activeTerm";

export default async function AdminAnalyticsPage() {
  await requireRole("ADMIN");
  const term = await getActiveTerm();

  const [users, paymentsByStatus, resultsAgg] = await Promise.all([
    prisma.user.groupBy({ by: ["role"], _count: { role: true } }),
    term
      ? prisma.payment.groupBy({ by: ["status"], where: { termId: term.id }, _count: { status: true }, _sum: { amount: true } })
      : Promise.resolve([]),
    term
      ? prisma.result.aggregate({ where: { termId: term.id }, _avg: { totalScore: true }, _count: { id: true } })
      : Promise.resolve(null),
  ]);

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border bg-white p-5">
        <h2 className="text-sm font-semibold text-zinc-900">Analytics</h2>
        <p className="mt-1 text-sm text-zinc-600">System overview. Payment/performance analytics are scoped to the active term.</p>
      </section>

      <section className="rounded-2xl border bg-white p-5">
        <h3 className="text-sm font-semibold text-zinc-900">Users</h3>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {users.map((u) => (
            <div key={u.role} className="rounded-xl border bg-zinc-50 p-4">
              <div className="text-xs text-zinc-600">{u.role}</div>
              <div className="mt-1 text-2xl font-semibold text-zinc-900">{u._count.role}</div>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-2xl border bg-white p-5">
        <h3 className="text-sm font-semibold text-zinc-900">Payments (active term)</h3>
        {term ? (
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {paymentsByStatus.map((p) => (
              <div key={p.status} className="rounded-xl border bg-zinc-50 p-4">
                <div className="text-xs text-zinc-600">{p.status}</div>
                <div className="mt-1 text-xl font-semibold text-zinc-900">{p._count.status}</div>
                <div className="mt-1 text-xs text-zinc-600">Amount: ₦{(p._sum.amount ?? 0).toLocaleString()}</div>
              </div>
            ))}
          </div>
        ) : (
          <div className="mt-4 rounded-xl border bg-zinc-50 p-4 text-sm text-zinc-700">No active term configured.</div>
        )}
      </section>

      <section className="rounded-2xl border bg-white p-5">
        <h3 className="text-sm font-semibold text-zinc-900">Performance (active term)</h3>
        {term && resultsAgg ? (
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border bg-zinc-50 p-4">
              <div className="text-xs text-zinc-600">Results count</div>
              <div className="mt-1 text-2xl font-semibold text-zinc-900">{resultsAgg._count.id}</div>
            </div>
            <div className="rounded-xl border bg-zinc-50 p-4">
              <div className="text-xs text-zinc-600">Average total score</div>
              <div className="mt-1 text-2xl font-semibold text-zinc-900">{Math.round((resultsAgg._avg.totalScore ?? 0) * 10) / 10}</div>
            </div>
          </div>
        ) : (
          <div className="mt-4 rounded-xl border bg-zinc-50 p-4 text-sm text-zinc-700">No active term/results.</div>
        )}
      </section>
    </div>
  );
}

