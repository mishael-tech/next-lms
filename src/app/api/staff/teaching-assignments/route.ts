import { prisma } from "@/server/db";
import { requireApiRole } from "@/server/auth/api-guard";
import { jsonError, jsonOk } from "@/server/http/response";
import { AppError } from "@/server/http/errors";

export const runtime = "nodejs";

export async function GET() {
  try {
    const session = await requireApiRole("STAFF");
    const staff = await prisma.staffProfile.findUnique({ where: { userId: session.userId }, select: { id: true } });
    if (!staff) throw new AppError({ status: 400, code: "STAFF_PROFILE_MISSING", message: "Staff profile missing." });

    const items = await prisma.teachingAssignment.findMany({
      where: { staffId: staff.id },
      orderBy: [{ classroom: { name: "asc" } }, { subject: { code: "asc" } }],
      select: {
        classroomId: true,
        subjectId: true,
        classroom: { select: { name: true } },
        subject: { select: { code: true, name: true } },
      },
    });

    return jsonOk({
      items: items.map((i) => ({
        classroomId: i.classroomId,
        classroomName: i.classroom.name,
        subjectId: i.subjectId,
        subjectCode: i.subject.code,
        subjectName: i.subject.name,
      })),
    });
  } catch (err) {
    return jsonError(err);
  }
}

