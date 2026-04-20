import { z } from "zod";
import { prisma } from "@/server/db";
import { requireApiRole } from "@/server/auth/api-guard";
import { jsonError, jsonOk } from "@/server/http/response";
import { getActiveTerm } from "@/server/academics/activeTerm";
import { validateAndComputeScores } from "@/server/academics/grading";
import { AppError } from "@/server/http/errors";

export const runtime = "nodejs";

const schema = z.object({
  admissionNo: z.string().min(3),
  subjectCode: z.string().min(2),
  assignmentScore: z.number().int().min(0),
  testScore: z.number().int().min(0),
  examScore: z.number().int().min(0),
  termId: z.string().optional(),
});

export async function POST(req: Request) {
  try {
    const session = await requireApiRole("STAFF");
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) throw new AppError({ status: 400, code: "VALIDATION_ERROR", message: "Invalid payload." });

    const staff = await prisma.staffProfile.findUnique({ where: { userId: session.userId }, select: { id: true } });
    if (!staff) throw new AppError({ status: 400, code: "STAFF_PROFILE_MISSING", message: "Staff profile missing." });

    const term = parsed.data.termId
      ? await prisma.term.findUnique({ where: { id: parsed.data.termId }, select: { id: true } })
      : await getActiveTerm();
    if (!term) throw new AppError({ status: 400, code: "NO_TERM", message: "No term selected (and no active term configured)." });

    const student = await prisma.studentProfile.findUnique({
      where: { admissionNo: parsed.data.admissionNo },
      select: { id: true, userId: true },
    });
    if (!student) throw new AppError({ status: 404, code: "STUDENT_NOT_FOUND", message: "Student not found." });

    const enrollment = await prisma.enrollment.findFirst({
      where: { studentId: student.id, termId: term.id },
      select: { classroomId: true },
    });
    if (!enrollment) throw new AppError({ status: 400, code: "NOT_ENROLLED", message: "Student not enrolled for this term." });

    const subject = await prisma.subject.findUnique({
      where: { code: parsed.data.subjectCode },
      select: { id: true },
    });
    if (!subject) throw new AppError({ status: 404, code: "SUBJECT_NOT_FOUND", message: "Subject not found." });

    const canTeach = await prisma.teachingAssignment.count({
      where: { staffId: staff.id, classroomId: enrollment.classroomId, subjectId: subject.id },
    });
    if (!canTeach) throw new AppError({ status: 403, code: "NOT_ASSIGNED", message: "You are not assigned to this class/subject." });

    const computed = validateAndComputeScores({
      assignment: parsed.data.assignmentScore,
      test: parsed.data.testScore,
      exam: parsed.data.examScore,
    });

    const result = await prisma.result.upsert({
      where: { studentId_subjectId_termId: { studentId: student.id, subjectId: subject.id, termId: term.id } },
      create: {
        studentId: student.id,
        subjectId: subject.id,
        termId: term.id,
        classroomId: enrollment.classroomId,
        assignmentScore: computed.assignment,
        testScore: computed.test,
        examScore: computed.exam,
        totalScore: computed.total,
        grade: computed.grade,
        updatedById: session.userId,
      },
      update: {
        assignmentScore: computed.assignment,
        testScore: computed.test,
        examScore: computed.exam,
        totalScore: computed.total,
        grade: computed.grade,
        classroomId: enrollment.classroomId,
        updatedById: session.userId,
      },
      select: { id: true, totalScore: true, grade: true },
    });

    await prisma.notification.create({
      data: {
        userId: student.userId,
        title: "Result updated",
        body: `A result has been updated for ${parsed.data.subjectCode}.`,
      },
    });

    return jsonOk({ result });
  } catch (err) {
    return jsonError(err);
  }
}

