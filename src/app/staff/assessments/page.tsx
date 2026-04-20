import Link from "next/link";
import { requireRole } from "@/server/auth/require";
import { prisma } from "@/server/db";
import { getActiveTerm } from "@/server/academics/activeTerm";

export default async function StaffAssessmentsPage() {
  const session = await requireRole("STAFF");
  const staff = await prisma.staffProfile.findUnique({ where: { userId: session.userId }, select: { id: true } });
  if (!staff) return <div className="rounded-2xl border bg-white p-5">Staff profile missing.</div>;

  const term = await getActiveTerm();
  if (!term) return <div className="rounded-2xl border bg-white p-5">No active term configured.</div>;

  const list = await prisma.assessment.findMany({
    where: { createdById: staff.id, termId: term.id },
    orderBy: { createdAt: "desc" },
    take: 50,
    select: {
      id: true,
      type: true,
      title: true,
      isPublished: true,
      durationMinutes: true,
      startsAt: true,
      endsAt: true,
      classroom: { select: { name: true } },
      subject: { select: { code: true, name: true } },
      _count: { select: { questions: true, submissions: true, attempts: true } },
    },
  });

  return (
    <section className="rounded-2xl border bg-white p-5">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-sm font-semibold text-zinc-900">Assessments</h2>
          <p className="mt-1 text-sm text-zinc-600">Create assignments, tests, and exams for your classes.</p>
        </div>
        <Link className="h-9 rounded-lg bg-zinc-900 px-3 py-2 text-sm font-medium text-white hover:bg-zinc-800" href="/staff/assessments/new">
          New assessment
        </Link>
      </div>

      <div className="mt-4 space-y-3">
        {list.length ? (
          list.map((a) => (
            <div key={a.id} className="rounded-xl border p-4">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <div className="text-sm font-semibold text-zinc-900">
                    {a.title}{" "}
                    <span className="ml-2 rounded-md bg-zinc-100 px-2 py-0.5 text-xs font-medium text-zinc-700">
                      {a.type}
                    </span>
                    {a.isPublished ? (
                      <span className="ml-2 rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-900">
                        PUBLISHED
                      </span>
                    ) : (
                      <span className="ml-2 rounded-md bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-900">
                        DRAFT
                      </span>
                    )}
                  </div>
                  <div className="mt-1 text-xs text-zinc-600">
                    {a.classroom.name} • {a.subject.name} ({a.subject.code})
                    {a.type !== "ASSIGNMENT" ? ` • ${a.durationMinutes ?? "—"} min` : ""}
                  </div>
                  <div className="mt-1 text-xs text-zinc-500">
                    Questions: {a._count.questions} • Attempts: {a._count.attempts} • Submissions: {a._count.submissions}
                  </div>
                </div>
                <div className="flex gap-2">
                  <Link className="h-9 rounded-lg border px-3 py-2 text-sm hover:bg-zinc-50" href={`/staff/assessments/${a.id}`}>
                    Manage
                  </Link>
                  {a.type === "ASSIGNMENT" ? (
                    <Link className="h-9 rounded-lg border px-3 py-2 text-sm hover:bg-zinc-50" href={`/staff/assessments/${a.id}/submissions`}>
                      Submissions
                    </Link>
                  ) : (
                    <Link className="h-9 rounded-lg border px-3 py-2 text-sm hover:bg-zinc-50" href={`/staff/assessments/${a.id}/questions`}>
                      Questions
                    </Link>
                  )}
                </div>
              </div>
            </div>
          ))
        ) : (
          <div className="rounded-xl border bg-zinc-50 p-4 text-sm text-zinc-700">No assessments yet.</div>
        )}
      </div>
    </section>
  );
}

