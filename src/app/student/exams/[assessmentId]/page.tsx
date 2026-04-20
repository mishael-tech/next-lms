import { ExamClient } from "@/app/student/exams/exam-client";

export default async function ExamPage({ params }: { params: Promise<{ assessmentId: string }> }) {
  const { assessmentId } = await params;
  return <ExamClient assessmentId={assessmentId} />;
}

