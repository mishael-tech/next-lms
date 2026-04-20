import { requireRole } from "@/server/auth/require";
import { prisma } from "@/server/db";
import Link from "next/link";
import { gradeSubmissionAction } from "@/app/staff/assessments/[assessmentId]/submissions/server-actions";

export default async function StaffSubmissionsPage({ params }: { params: Promise<{ assessmentId: string }> }) {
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
      createdById: true,
      subject: { select: { code: true } },
      submissions: {
        orderBy: { submittedAt: "desc" },
        select: {
          id: true,
          contentText: true,
          fileUrl: true,
          submittedAt: true,
          gradedAt: true,
          score: true,
          feedback: true,
          student: { select: { admissionNo: true, firstName: true, lastName: true } },
        },
      },
    },
  });
  if (!assessment || assessment.createdById !== staff.id) return <div className="rounded-2xl border bg-white p-5">Assessment not found.</div>;
  if (assessment.type !== "ASSIGNMENT") return <div className="rounded-2xl border bg-white p-5">Only assignments have submissions.</div>;

  return (
    <section className="rounded-2xl border bg-white p-5">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-sm font-semibold text-zinc-900">Submissions</h2>
          <p className="mt-1 text-sm text-zinc-600">{assessment.title}</p>
        </div>
        <Link className="h-9 rounded-lg border px-3 py-2 text-sm hover:bg-zinc-50" href={`/staff/assessments/${assessment.id}`}>
          Back
        </Link>
      </div>

      <div className="mt-4 space-y-3">
        {assessment.submissions.length ? (
          assessment.submissions.map((s) => (
            <div key={s.id} className="rounded-xl border p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-zinc-900">
                    {s.student.firstName} {s.student.lastName}{" "}
                    <span className="text-xs font-medium text-zinc-500">({s.student.admissionNo})</span>
                  </div>
                  <div className="mt-1 text-xs text-zinc-600">Submitted {new Date(s.submittedAt).toLocaleString()}</div>
                  {s.fileUrl ? (
                    <a className="mt-2 inline-block text-sm font-medium text-zinc-900 underline underline-offset-4" href={s.fileUrl} target="_blank" rel="noreferrer">
                      Open file
                    </a>
                  ) : null}
                  {s.contentText ? <pre className="mt-3 whitespace-pre-wrap text-sm text-zinc-800">{s.contentText}</pre> : null}
                  <div className="mt-2 text-xs text-zinc-600">
                    {s.gradedAt ? `Graded (${s.score ?? "—"}) • ${new Date(s.gradedAt).toLocaleString()}` : "Not graded"}
                  </div>
                  {s.feedback ? <div className="mt-2 text-sm text-zinc-800">Feedback: {s.feedback}</div> : null}
                </div>

                <form action={gradeSubmissionAction.bind(null, assessment.id, s.id)} className="flex w-full max-w-sm flex-col gap-2">
                  <label className="flex flex-col gap-1">
                    <span className="text-xs font-medium text-zinc-600">Score (0-30)</span>
                    <input name="score" type="number" min={0} max={30} defaultValue={s.score ?? ""} className="h-10 rounded-lg border px-3 text-sm outline-none focus:ring-2 focus:ring-zinc-900/10" />
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="text-xs font-medium text-zinc-600">Feedback</span>
                    <textarea name="feedback" defaultValue={s.feedback ?? ""} className="min-h-[72px] rounded-lg border px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-zinc-900/10" />
                  </label>
                  <button className="h-10 rounded-lg bg-zinc-900 px-3 text-sm font-medium text-white hover:bg-zinc-800">Save grade</button>
                  <div className="text-[11px] text-zinc-500">
                    Saving grade also updates the student’s <span className="font-mono">{assessment.subject.code}</span> result (assignment component).
                  </div>
                </form>
              </div>
            </div>
          ))
        ) : (
          <div className="rounded-xl border bg-zinc-50 p-4 text-sm text-zinc-700">No submissions yet.</div>
        )}
      </div>
    </section>
  );
}

