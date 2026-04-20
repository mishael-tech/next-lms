import { requireRole } from "@/server/auth/require";
import { prisma } from "@/server/db";
import { assignTeacherAction, removeTeacherAssignmentAction } from "@/app/admin/assignments/server-actions";

export default async function AdminTeacherAssignmentsPage() {
  await requireRole("ADMIN");

  const [staffUsers, classes, subjects, links] = await Promise.all([
    prisma.user.findMany({
      where: { role: "STAFF" },
      orderBy: { email: "asc" },
      select: { id: true, email: true, staffProfile: { select: { staffNo: true, firstName: true, lastName: true } } },
    }),
    prisma.classroom.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
    prisma.subject.findMany({ orderBy: { code: "asc" }, select: { id: true, code: true, name: true } }),
    prisma.teachingAssignment.findMany({
      orderBy: [{ classroom: { name: "asc" } }, { subject: { code: "asc" } }],
      select: {
        id: true,
        classroom: { select: { name: true } },
        subject: { select: { code: true, name: true } },
        staff: { select: { staffNo: true, firstName: true, lastName: true, user: { select: { email: true } } } },
      },
    }),
  ]);

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border bg-white p-5">
        <h2 className="text-sm font-semibold text-zinc-900">Assign teachers</h2>
        <p className="mt-1 text-sm text-zinc-600">Assign a staff member to teach a class + subject.</p>

        <form action={assignTeacherAction} className="mt-4 grid gap-3 sm:grid-cols-3">
          <select name="staffUserId" className="h-11 rounded-lg border px-3 text-sm">
            {staffUsers.map((u) => (
              <option key={u.id} value={u.id}>
                {u.staffProfile ? `${u.staffProfile.firstName} ${u.staffProfile.lastName} (${u.staffProfile.staffNo})` : u.email}
              </option>
            ))}
          </select>
          <select name="classroomId" className="h-11 rounded-lg border px-3 text-sm">
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <select name="subjectId" className="h-11 rounded-lg border px-3 text-sm">
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({s.code})
              </option>
            ))}
          </select>
          <button className="sm:col-span-3 h-11 rounded-lg bg-zinc-900 px-4 text-sm font-medium text-white hover:bg-zinc-800">Assign</button>
        </form>
      </section>

      <section className="rounded-2xl border bg-white p-5">
        <h3 className="text-sm font-semibold text-zinc-900">Current assignments</h3>
        <div className="mt-4 space-y-2">
          {links.map((l) => (
            <div key={l.id} className="flex items-center justify-between rounded-xl border p-4">
              <div>
                <div className="text-sm font-semibold text-zinc-900">
                  {l.classroom.name} • {l.subject.name} ({l.subject.code})
                </div>
                <div className="mt-1 text-xs text-zinc-600">
                  {l.staff.firstName} {l.staff.lastName} ({l.staff.staffNo}) • {l.staff.user.email}
                </div>
              </div>
              <form action={removeTeacherAssignmentAction.bind(null, l.id)}>
                <button className="h-9 rounded-lg border border-red-200 bg-red-50 px-3 text-sm font-medium text-red-900 hover:bg-red-100">Remove</button>
              </form>
            </div>
          ))}
          {!links.length ? <div className="rounded-xl border bg-zinc-50 p-4 text-sm text-zinc-700">No assignments.</div> : null}
        </div>
      </section>
    </div>
  );
}

