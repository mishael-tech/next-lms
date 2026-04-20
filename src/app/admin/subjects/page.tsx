import { requireRole } from "@/server/auth/require";
import { prisma } from "@/server/db";
import { createSubjectAction, deleteSubjectAction } from "@/app/admin/subjects/server-actions";

export default async function AdminSubjectsPage() {
  await requireRole("ADMIN");
  const subjects = await prisma.subject.findMany({ orderBy: { code: "asc" }, select: { id: true, code: true, name: true, _count: { select: { teacherLinks: true } } } });

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border bg-white p-5">
        <h2 className="text-sm font-semibold text-zinc-900">Subjects</h2>
        <form action={createSubjectAction} className="mt-4 grid gap-3 sm:grid-cols-3">
          <input name="code" placeholder="Code e.g. MTH" className="h-11 rounded-lg border px-3 text-sm outline-none focus:ring-2 focus:ring-zinc-900/10" />
          <input name="name" placeholder="Name e.g. Mathematics" className="h-11 rounded-lg border px-3 text-sm outline-none focus:ring-2 focus:ring-zinc-900/10" />
          <button className="h-11 rounded-lg bg-zinc-900 px-4 text-sm font-medium text-white hover:bg-zinc-800">Add</button>
        </form>
      </section>

      <section className="rounded-2xl border bg-white p-5">
        <h3 className="text-sm font-semibold text-zinc-900">All subjects</h3>
        <div className="mt-4 space-y-2">
          {subjects.map((s) => (
            <div key={s.id} className="flex items-center justify-between rounded-xl border p-4">
              <div>
                <div className="text-sm font-semibold text-zinc-900">{s.name} <span className="ml-2 font-mono text-xs text-zinc-500">{s.code}</span></div>
                <div className="mt-1 text-xs text-zinc-600">Teacher assignments: {s._count.teacherLinks}</div>
              </div>
              <form action={deleteSubjectAction.bind(null, s.id)}>
                <button className="h-9 rounded-lg border border-red-200 bg-red-50 px-3 text-sm font-medium text-red-900 hover:bg-red-100">Delete</button>
              </form>
            </div>
          ))}
          {!subjects.length ? <div className="rounded-xl border bg-zinc-50 p-4 text-sm text-zinc-700">No subjects.</div> : null}
        </div>
      </section>
    </div>
  );
}

