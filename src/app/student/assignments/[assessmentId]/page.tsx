import { requireRole } from "@/server/auth/require";
import { prisma } from "@/server/db";
import { getActiveTerm } from "@/server/academics/activeTerm";
import { hasApprovedPaymentForTerm } from "@/server/payments/status";
import { AssignmentSubmitForm } from "@/app/student/assignments/assignment-submit-form";

export default async function StudentAssignmentPage({ params }: { params: Promise<{ assessmentId: string }> }) {
  const session = await requireRole("STUDENT");
  const { assessmentId } = await params;

  const term = await getActiveTerm();
  if (!term) return <div className="rounded-2xl border bg-white p-5">No active term configured.</div>;

  const student = await prisma.studentProfile.findUnique({ where: { userId: session.userId }, select: { id: true } });
  if (!student) return <div className="rounded-2xl border bg-white p-5">Student profile missing.</div>;

  const hasPaid = await hasApprovedPaymentForTerm({ studentId: student.id, termId: term.id });
  if (!hasPaid) {
    return (
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5">
        <div className="text-sm font-semibold text-amber-900">Locked</div>
        <p className="mt-1 text-sm text-amber-900/80">Fees must be approved to access assignments.</p>
      </div>
    );
  }

  const assessment = await prisma.assessment.findUnique({
    where: { id: assessmentId },
    select: { id: true, type: true, title: true, description: true, isPublished: true, termId: true },
  });
  if (!assessment || assessment.type !== "ASSIGNMENT" || !assessment.isPublished || assessment.termId !== term.id) {
    return <div className="rounded-2xl border bg-white p-5">Assignment not found.</div>;
  }

  const submission = await prisma.submission.findUnique({
    where: { assessmentId_studentId: { assessmentId, studentId: student.id } },
    select: { id: true, contentText: true, fileUrl: true, submittedAt: true, gradedAt: true, score: true, feedback: true },
  });

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border bg-white p-5">
        <h2 className="text-lg font-semibold text-zinc-900">{assessment.title}</h2>
        {assessment.description ? <p className="mt-2 text-sm text-zinc-700">{assessment.description}</p> : null}
      </section>

      <section className="rounded-2xl border bg-white p-5">
        <h3 className="text-sm font-semibold text-zinc-900">Your submission</h3>
        {submission ? (
          <div className="mt-3 rounded-xl border bg-zinc-50 p-4 text-sm text-zinc-800">
            <div className="text-xs text-zinc-600">Submitted {new Date(submission.submittedAt).toLocaleString()}</div>
            {submission.fileUrl ? (
              <a className="mt-2 inline-block font-medium underline underline-offset-4" href={submission.fileUrl} target="_blank" rel="noreferrer">
                Open uploaded file
              </a>
            ) : null}
            {submission.contentText ? <pre className="mt-3 whitespace-pre-wrap text-sm text-zinc-800">{submission.contentText}</pre> : null}
            <div className="mt-3 text-xs text-zinc-600">
              {submission.gradedAt ? `Graded (${submission.score ?? "—"}) • ${new Date(submission.gradedAt).toLocaleString()}` : "Not graded yet"}
            </div>
            {submission.feedback ? <div className="mt-2 text-sm text-zinc-800">Feedback: {submission.feedback}</div> : null}
          </div>
        ) : (
          <div className="mt-3 rounded-xl border bg-zinc-50 p-4 text-sm text-zinc-700">No submission yet.</div>
        )}

        <div className="mt-4">
          <AssignmentSubmitForm assessmentId={assessment.id} />
        </div>
      </section>
    </div>
  );
}

