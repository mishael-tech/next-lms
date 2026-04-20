import Link from "next/link";
import { prisma } from "@/server/db";
import { requireRole } from "@/server/auth/require";
import { deleteAssessmentAction, togglePublishAction, updateAssessmentAction } from "@/app/staff/assessments/[assessmentId]/actions";

export default async function StaffAssessmentManagePage({ params }: { params: Promise<{ assessmentId: string }> }) {
  const session = await requireRole("STAFF");
  const { assessmentId } = await params;

  const staff = await prisma.staffProfile.findUnique({ where: { userId: session.userId }, select: { id: true } });
  if (!staff) return <div className="rounded-2xl border bg-white p-5">Staff profile missing.</div>;

  const assessment = await prisma.assessment.findUnique({
    where: { id: assessmentId },
    select: {
      id: true,
      type: true,
      title: true,
      description: true,
      isPublished: true,
      durationMinutes: true,
      startsAt: true,
      endsAt: true,
      shuffleQuestions: true,
      createdById: true,
      classroom: { select: { name: true } },
      subject: { select: { code: true, name: true } },
      _count: { select: { questions: true, submissions: true, attempts: true } },
    },
  });

  if (!assessment || assessment.createdById !== staff.id) {
    return <div className="rounded-2xl border bg-white p-5">Assessment not found.</div>;
  }

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border bg-white p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="text-xs font-medium text-zinc-500">
              {assessment.classroom.name} • {assessment.subject.name} ({assessment.subject.code})
            </div>
            <h2 className="mt-1 text-lg font-semibold text-zinc-900">{assessment.title}</h2>
            <div className="mt-1 text-xs text-zinc-600">
              Type: {assessment.type} • Questions: {assessment._count.questions} • Attempts: {assessment._count.attempts} • Submissions: {assessment._count.submissions}
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <form action={togglePublishAction.bind(null, assessment.id)}>
              <button className="h-9 rounded-lg bg-zinc-900 px-3 text-sm font-medium text-white hover:bg-zinc-800">
                {assessment.isPublished ? "Unpublish" : "Publish"}
              </button>
            </form>
            {assessment.type === "ASSIGNMENT" ? (
              <Link className="h-9 rounded-lg border px-3 text-sm hover:bg-zinc-50" href={`/staff/assessments/${assessment.id}/submissions`}>
                View submissions
              </Link>
            ) : (
              <Link className="h-9 rounded-lg border px-3 text-sm hover:bg-zinc-50" href={`/staff/assessments/${assessment.id}/questions`}>
                Edit questions
              </Link>
            )}
            <form action={deleteAssessmentAction.bind(null, assessment.id)}>
              <button className="h-9 rounded-lg border border-red-200 bg-red-50 px-3 text-sm font-medium text-red-900 hover:bg-red-100">
                Delete
              </button>
            </form>
          </div>
        </div>
      </section>

      <section className="rounded-2xl border bg-white p-5">
        <h3 className="text-sm font-semibold text-zinc-900">Settings</h3>
        <form action={updateAssessmentAction.bind(null, assessment.id)} className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className="flex flex-col gap-1 sm:col-span-2">
            <span className="text-sm font-medium">Title</span>
            <input name="title" defaultValue={assessment.title} className="h-11 rounded-lg border px-3 outline-none focus:ring-2 focus:ring-zinc-900/10" />
          </label>

          <label className="flex flex-col gap-1 sm:col-span-2">
            <span className="text-sm font-medium">Description</span>
            <textarea name="description" defaultValue={assessment.description ?? ""} className="min-h-[96px] rounded-lg border px-3 py-2 outline-none focus:ring-2 focus:ring-zinc-900/10" />
          </label>

          {assessment.type !== "ASSIGNMENT" ? (
            <label className="flex flex-col gap-1">
              <span className="text-sm font-medium">Duration (minutes)</span>
              <input
                name="durationMinutes"
                type="number"
                min={1}
                defaultValue={assessment.durationMinutes ?? ""}
                className="h-11 rounded-lg border px-3 outline-none focus:ring-2 focus:ring-zinc-900/10"
              />
            </label>
          ) : (
            <div className="hidden sm:block" />
          )}

          <label className="flex flex-col gap-1">
            <span className="text-sm font-medium">Starts at</span>
            <input
              name="startsAt"
              type="datetime-local"
              defaultValue={assessment.startsAt ? new Date(assessment.startsAt).toISOString().slice(0, 16) : ""}
              className="h-11 rounded-lg border px-3 outline-none focus:ring-2 focus:ring-zinc-900/10"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-sm font-medium">Ends at</span>
            <input
              name="endsAt"
              type="datetime-local"
              defaultValue={assessment.endsAt ? new Date(assessment.endsAt).toISOString().slice(0, 16) : ""}
              className="h-11 rounded-lg border px-3 outline-none focus:ring-2 focus:ring-zinc-900/10"
            />
          </label>

          {assessment.type !== "ASSIGNMENT" ? (
            <label className="flex items-center gap-2 sm:col-span-2">
              <input name="shuffleQuestions" type="checkbox" defaultChecked={assessment.shuffleQuestions} />
              <span className="text-sm text-zinc-700">Shuffle questions for each student</span>
            </label>
          ) : null}

          <div className="sm:col-span-2">
            <button className="h-11 rounded-lg bg-zinc-900 px-4 text-white hover:bg-zinc-800">Save changes</button>
          </div>
        </form>
      </section>
    </div>
  );
}

