import { prisma } from "@/server/db";

export async function getStudentByUserId(userId: string) {
  return await prisma.studentProfile.findUnique({
    where: { userId },
    select: {
      id: true,
      admissionNo: true,
      firstName: true,
      lastName: true,
      classroom: { select: { id: true, name: true, level: true } },
    },
  });
}

export async function listStudentSubjectsForTerm(params: { studentId: string; termId: string }) {
  const enrollment = await prisma.enrollment.findFirst({
    where: { studentId: params.studentId, termId: params.termId },
    select: { classroomId: true },
  });
  if (!enrollment) return [];

  const subjects = await prisma.teachingAssignment.findMany({
    where: { classroomId: enrollment.classroomId },
    select: { subject: { select: { id: true, code: true, name: true } } },
    distinct: ["subjectId"],
  });

  return subjects.map((s) => s.subject);
}

