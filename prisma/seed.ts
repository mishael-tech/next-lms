import "dotenv/config";
import { PrismaClient } from "../src/generated/prisma/client";
import { hashPassword } from "../src/server/auth/password";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";

const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 5 });
const prisma = new PrismaClient({ adapter: new PrismaPg(pool) });

async function main() {
  const adminPass = await hashPassword("AdminPass123!");
  const staffPass = await hashPassword("StaffPass123!");
  const cashierPass = await hashPassword("CashierPass123!");
  const studentPass = await hashPassword("StudentPass123!");

  const [admin, staffUser, cashierUser, studentUser] = await Promise.all([
    prisma.user.upsert({
      where: { email: "admin@school.test" },
      update: {},
      create: { email: "admin@school.test", passwordHash: adminPass, role: "ADMIN" },
      select: { id: true },
    }),
    prisma.user.upsert({
      where: { email: "teacher@school.test" },
      update: {},
      create: {
        email: "teacher@school.test",
        passwordHash: staffPass,
        role: "STAFF",
        staffProfile: { create: { staffNo: "TCH-001", firstName: "Ada", lastName: "Teacher" } },
      },
      select: { id: true, staffProfile: { select: { id: true } } },
    }),
    prisma.user.upsert({
      where: { email: "cashier@school.test" },
      update: {},
      create: { email: "cashier@school.test", passwordHash: cashierPass, role: "CASHIER" },
      select: { id: true },
    }),
    prisma.user.upsert({
      where: { email: "student@school.test" },
      update: {},
      create: {
        email: "student@school.test",
        passwordHash: studentPass,
        role: "STUDENT",
        studentProfile: { create: { admissionNo: "STD-001", firstName: "Bola", lastName: "Student" } },
      },
      select: { id: true, studentProfile: { select: { id: true } } },
    }),
  ]);

  const session = await prisma.academicSession.upsert({
    where: { name: "2025/2026" },
    update: { isActive: true },
    create: { name: "2025/2026", isActive: true },
    select: { id: true },
  });

  await prisma.term.updateMany({ data: { isActive: false } });
  const term = await prisma.term.upsert({
    where: { academicSessionId_name: { academicSessionId: session.id, name: "FIRST" } },
    update: { isActive: true, feeAmount: 50000 },
    create: {
      academicSessionId: session.id,
      name: "FIRST",
      startsAt: new Date("2026-01-10T00:00:00.000Z"),
      endsAt: new Date("2026-04-30T23:59:59.000Z"),
      feeAmount: 50000,
      isActive: true,
    },
    select: { id: true },
  });

  const classroom = await prisma.classroom.upsert({
    where: { name: "SS2 A" },
    update: { level: "SS2" },
    create: { name: "SS2 A", level: "SS2" },
    select: { id: true },
  });

  const subjects = await Promise.all([
    prisma.subject.upsert({ where: { code: "MTH" }, update: {}, create: { code: "MTH", name: "Mathematics" } }),
    prisma.subject.upsert({ where: { code: "ENG" }, update: {}, create: { code: "ENG", name: "English" } }),
  ]);

  if (studentUser.studentProfile?.id) {
    await prisma.studentProfile.update({
      where: { id: studentUser.studentProfile.id },
      data: { classroomId: classroom.id },
    });
    await prisma.enrollment.upsert({
      where: { studentId_classroomId_termId: { studentId: studentUser.studentProfile.id, classroomId: classroom.id, termId: term.id } },
      update: {},
      create: { studentId: studentUser.studentProfile.id, classroomId: classroom.id, termId: term.id },
    });
  }

  if (staffUser.staffProfile?.id) {
    await prisma.teachingAssignment.upsert({
      where: { staffId_classroomId_subjectId: { staffId: staffUser.staffProfile.id, classroomId: classroom.id, subjectId: subjects[0].id } },
      update: {},
      create: { staffId: staffUser.staffProfile.id, classroomId: classroom.id, subjectId: subjects[0].id },
    });
  }

  // Create a sample EXAM with questions
  if (staffUser.staffProfile?.id) {
    const exam = await prisma.assessment.upsert({
      where: { id: "seed-exam-mth" },
      update: { isPublished: true },
      create: {
        id: "seed-exam-mth",
        type: "EXAM",
        title: "Mathematics Term Exam (Sample)",
        classroomId: classroom.id,
        subjectId: subjects[0].id,
        termId: term.id,
        createdById: staffUser.staffProfile.id,
        durationMinutes: 10,
        shuffleQuestions: true,
        isPublished: true,
        startsAt: new Date("2026-02-01T08:00:00.000Z"),
        endsAt: new Date("2026-12-31T23:59:59.000Z"),
      },
      select: { id: true },
    });

    await prisma.question.deleteMany({ where: { assessmentId: exam.id } });
    await prisma.question.create({
      data: {
        assessmentId: exam.id,
        prompt: "2 + 2 = ?",
        points: 1,
        position: 1,
        options: {
          create: [
            { text: "3", position: 1, isCorrect: false },
            { text: "4", position: 2, isCorrect: true },
            { text: "5", position: 3, isCorrect: false },
          ],
        },
      },
    });
    await prisma.question.create({
      data: {
        assessmentId: exam.id,
        prompt: "10 / 2 = ?",
        points: 1,
        position: 2,
        options: {
          create: [
            { text: "4", position: 1, isCorrect: false },
            { text: "5", position: 2, isCorrect: true },
            { text: "6", position: 3, isCorrect: false },
          ],
        },
      },
    });
  }

  // Create a sample ASSIGNMENT (published)
  if (staffUser.staffProfile?.id) {
    await prisma.assessment.upsert({
      where: { id: "seed-assignment-eng" },
      update: { isPublished: true },
      create: {
        id: "seed-assignment-eng",
        type: "ASSIGNMENT",
        title: "English Assignment (Sample)",
        description: "Write a short essay (150-200 words) on the topic: 'My role model'.",
        classroomId: classroom.id,
        subjectId: subjects[1].id,
        termId: term.id,
        createdById: staffUser.staffProfile.id,
        isPublished: true,
      },
    });
  }

  // Create a sample study material (placeholder file URL)
  if (staffUser.staffProfile?.id) {
    await prisma.studyMaterial
      .create({
        data: {
          title: "Mathematics Revision Sheet (Sample)",
          description: "Quick revision material for SS2.",
          fileUrl: "/uploads/sample-material.png",
          classroomId: classroom.id,
          subjectId: subjects[0].id,
          termId: term.id,
          createdById: staffUser.staffProfile.id,
        },
      })
      .catch(() => null);
  }

  // Pre-approve payment for sample student so student features are unlocked
  if (studentUser.studentProfile?.id) {
    await prisma.payment.upsert({
      where: { reference: "PAY-SEED-APPROVED" },
      update: { status: "APPROVED", reviewedById: cashierUser.id, reviewedAt: new Date() },
      create: {
        studentId: studentUser.studentProfile.id,
        termId: term.id,
        amount: 50000,
        status: "APPROVED",
        proofUrl: "/uploads/sample-proof.png",
        reference: "PAY-SEED-APPROVED",
        reviewedById: cashierUser.id,
        reviewedAt: new Date(),
      },
    });
  }

  // Optional: pre-approve payment for sample student (uncomment if you want exams unlocked by default)
  // if (studentUser.studentProfile?.id) {
  //   await prisma.payment.create({
  //     data: {
  //       studentId: studentUser.studentProfile.id,
  //       termId: term.id,
  //       amount: 50000,
  //       status: "APPROVED",
  //       proofUrl: "/uploads/sample.png",
  //       reference: "PAY-SEED-APPROVED",
  //       reviewedById: "<cashier-user-id>",
  //       reviewedAt: new Date(),
  //     },
  //   });
  // }

  await prisma.auditLog.create({
    data: { userId: admin.id, action: "SEED_COMPLETED", meta: { users: 4 } },
  });
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });

