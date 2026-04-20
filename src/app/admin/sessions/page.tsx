import { requireRole } from "@/server/auth/require";
import { prisma } from "@/server/db";
import { createOrUpdateTermAction, createSessionAction, setActiveTermAction } from "@/app/admin/sessions/server-actions";

export default async function AdminSessionsPage() {
  await requireRole("ADMIN");
  const sessions = await prisma.academicSession.findMany({
    orderBy: { name: "desc" },
    select: {
      id: true,
      name: true,
      isActive: true,
      terms: { orderBy: { name: "asc" }, select: { id: true, name: true, startsAt: true, endsAt: true, feeAmount: true, isActive: true } },
    },
  });

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border bg-white p-5">
        <h2 className="text-sm font-semibold text-zinc-900">Academic sessions</h2>
        <form action={createSessionAction} className="mt-4 flex flex-col gap-3 sm:flex-row">
          <input name="name" placeholder='e.g. "2026/2027"' className="h-11 flex-1 rounded-lg border px-3 text-sm outline-none focus:ring-2 focus:ring-zinc-900/10" />
          <button className="h-11 rounded-lg bg-zinc-900 px-4 text-sm font-medium text-white hover:bg-zinc-800">Add session</button>
        </form>
      </section>

      <section className="rounded-2xl border bg-white p-5">
        <h3 className="text-sm font-semibold text-zinc-900">Terms</h3>
        <p className="mt-1 text-sm text-zinc-600">Create/update terms and set the active term (used for fees/results/exams).</p>

        <form action={createOrUpdateTermAction} className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <select name="academicSessionId" className="h-11 rounded-lg border px-3 text-sm lg:col-span-2">
            {sessions.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
          <select name="name" className="h-11 rounded-lg border px-3 text-sm">
            <option value="FIRST">FIRST</option>
            <option value="SECOND">SECOND</option>
            <option value="THIRD">THIRD</option>
          </select>
          <input name="startsAt" type="date" className="h-11 rounded-lg border px-3 text-sm" />
          <input name="endsAt" type="date" className="h-11 rounded-lg border px-3 text-sm" />
          <input name="feeAmount" type="number" min={1} placeholder="Fee" className="h-11 rounded-lg border px-3 text-sm" />
          <button className="h-11 rounded-lg bg-zinc-900 px-4 text-sm font-medium text-white hover:bg-zinc-800 lg:col-span-6">Upsert term</button>
        </form>

        <div className="mt-6 space-y-4">
          {sessions.map((s) => (
            <div key={s.id} className="rounded-xl border p-4">
              <div className="text-sm font-semibold text-zinc-900">
                {s.name} {s.isActive ? <span className="ml-2 rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-900">ACTIVE SESSION</span> : null}
              </div>
              <div className="mt-3 grid gap-2 md:grid-cols-3">
                {s.terms.map((t) => (
                  <div key={t.id} className="rounded-xl border bg-zinc-50 p-4">
                    <div className="text-sm font-semibold text-zinc-900">
                      {t.name} {t.isActive ? <span className="ml-2 rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-900">ACTIVE TERM</span> : null}
                    </div>
                    <div className="mt-1 text-xs text-zinc-600">
                      {new Date(t.startsAt).toLocaleDateString()} → {new Date(t.endsAt).toLocaleDateString()}
                    </div>
                    <div className="mt-1 text-xs text-zinc-600">Fee: ₦{t.feeAmount.toLocaleString()}</div>
                    <form action={setActiveTermAction.bind(null, t.id)} className="mt-3">
                      <button className="h-9 rounded-lg bg-zinc-900 px-3 text-sm font-medium text-white hover:bg-zinc-800">Set active</button>
                    </form>
                  </div>
                ))}
                {!s.terms.length ? <div className="text-sm text-zinc-600">No terms yet.</div> : null}
              </div>
            </div>
          ))}
          {!sessions.length ? <div className="rounded-xl border bg-zinc-50 p-4 text-sm text-zinc-700">No sessions.</div> : null}
        </div>
      </section>
    </div>
  );
}

