import { requireRole } from "@/server/auth/require";
import { prisma } from "@/server/db";
import Link from "next/link";
import { addQuestionAction, deleteQuestionAction, publishToggleFromQuestionsAction } from "@/app/staff/assessments/[assessmentId]/questions/server-actions";

export default async function StaffQuestionsPage({ params }: { params: Promise<{ assessmentId: string }> }) {
  const session = await requireRole("STAFF");
  const { assessmentId } = await params;

  const staff = await prisma.staffProfile.findUnique({ where: { userId: session.userId }, select: { id: true } });
  if (!staff) return <div className="rounded-2xl border bg-white p-5">Staff profile missing.</div>;

  const assessment = await prisma.assessment.findUnique({
    where: { id: assessmentId },
    select: {
      id: true,
      title: true,
      type: true,
      isPublished: true,
      createdById: true,
      questions: {
        orderBy: { position: "asc" },
        select: { id: true, prompt: true, points: true, position: true, options: { orderBy: { position: "asc" }, select: { id: true, text: true, isCorrect: true } } },
      },
    },
  });
  if (!assessment || assessment.createdById !== staff.id) return <div className="rounded-2xl border bg-white p-5">Assessment not found.</div>;
  if (assessment.type === "ASSIGNMENT") return <div className="rounded-2xl border bg-white p-5">Assignments do not use online questions.</div>;

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border bg-white p-5">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-sm font-semibold text-zinc-900">Questions</h2>
            <p className="mt-1 text-sm text-zinc-600">{assessment.title}</p>
          </div>
          <div className="flex gap-2">
            <Link className="h-9 rounded-lg border px-3 py-2 text-sm hover:bg-zinc-50" href={`/staff/assessments/${assessment.id}`}>
              Back
            </Link>
            <form action={publishToggleFromQuestionsAction.bind(null, assessment.id)}>
              <button className="h-9 rounded-lg bg-zinc-900 px-3 text-sm font-medium text-white hover:bg-zinc-800">
                {assessment.isPublished ? "Unpublish" : "Publish"}
              </button>
            </form>
          </div>
        </div>
      </section>

      <section className="rounded-2xl border bg-white p-5">
        <h3 className="text-sm font-semibold text-zinc-900">Add question</h3>
        <form action={addQuestionAction.bind(null, assessment.id)} className="mt-4 grid gap-4">
          <label className="flex flex-col gap-1">
            <span className="text-sm font-medium">Prompt</span>
            <textarea name="prompt" required className="min-h-[84px] rounded-lg border px-3 py-2 outline-none focus:ring-2 focus:ring-zinc-900/10" />
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="flex flex-col gap-1">
              <span className="text-sm font-medium">Points</span>
              <input name="points" type="number" min={1} defaultValue={1} className="h-11 rounded-lg border px-3 outline-none focus:ring-2 focus:ring-zinc-900/10" />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-sm font-medium">Correct option (1-4)</span>
              <input name="correctIndex" type="number" min={1} max={4} defaultValue={1} className="h-11 rounded-lg border px-3 outline-none focus:ring-2 focus:ring-zinc-900/10" />
            </label>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="flex flex-col gap-1">
              <span className="text-sm font-medium">Option 1</span>
              <input name="o1" required className="h-11 rounded-lg border px-3 outline-none focus:ring-2 focus:ring-zinc-900/10" />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-sm font-medium">Option 2</span>
              <input name="o2" required className="h-11 rounded-lg border px-3 outline-none focus:ring-2 focus:ring-zinc-900/10" />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-sm font-medium">Option 3</span>
              <input name="o3" required className="h-11 rounded-lg border px-3 outline-none focus:ring-2 focus:ring-zinc-900/10" />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-sm font-medium">Option 4</span>
              <input name="o4" required className="h-11 rounded-lg border px-3 outline-none focus:ring-2 focus:ring-zinc-900/10" />
            </label>
          </div>
          <button className="h-11 w-fit rounded-lg bg-zinc-900 px-4 text-white hover:bg-zinc-800">Add</button>
        </form>
      </section>

      <section className="rounded-2xl border bg-white p-5">
        <h3 className="text-sm font-semibold text-zinc-900">Existing questions</h3>
        <div className="mt-4 space-y-3">
          {assessment.questions.length ? (
            assessment.questions.map((q) => (
              <div key={q.id} className="rounded-xl border p-4">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-zinc-500">
                      #{q.position} • {q.points} pt{q.points === 1 ? "" : "s"}
                    </div>
                    <div className="mt-1 text-sm font-medium text-zinc-900">{q.prompt}</div>
                    <ul className="mt-3 grid gap-1 text-sm text-zinc-700">
                      {q.options.map((o) => (
                        <li key={o.id} className={o.isCorrect ? "font-semibold text-emerald-700" : ""}>
                          {o.text}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <form action={deleteQuestionAction.bind(null, assessment.id, q.id)}>
                    <button className="h-9 rounded-lg border border-red-200 bg-red-50 px-3 text-sm font-medium text-red-900 hover:bg-red-100">
                      Delete
                    </button>
                  </form>
                </div>
              </div>
            ))
          ) : (
            <div className="rounded-xl border bg-zinc-50 p-4 text-sm text-zinc-700">No questions yet.</div>
          )}
        </div>
      </section>
    </div>
  );
}

