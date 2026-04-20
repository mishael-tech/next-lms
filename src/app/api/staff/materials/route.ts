import { prisma } from "@/server/db";
import { requireApiRole } from "@/server/auth/api-guard";
import { jsonError, jsonOk } from "@/server/http/response";
import { getActiveTerm } from "@/server/academics/activeTerm";
import { AppError } from "@/server/http/errors";

export const runtime = "nodejs";

export async function GET() {
  try {
    const session = await requireApiRole("STAFF");
    const staff = await prisma.staffProfile.findUnique({ where: { userId: session.userId }, select: { id: true } });
    if (!staff) throw new AppError({ status: 400, code: "STAFF_PROFILE_MISSING", message: "Staff profile missing." });

    const term = await getActiveTerm();
    if (!term) return jsonOk({ items: [] });

    const mats = await prisma.studyMaterial.findMany({
      where: { createdById: staff.id, termId: term.id },
      orderBy: { createdAt: "desc" },
      take: 50,
      select: {
        id: true,
        title: true,
        description: true,
        fileUrl: true,
        createdAt: true,
        classroom: { select: { name: true } },
        subject: { select: { code: true, name: true } },
      },
    });

    return jsonOk({
      items: mats.map((m) => ({
        id: m.id,
        title: m.title,
        description: m.description,
        fileUrl: m.fileUrl,
        createdAt: m.createdAt,
        classroomName: m.classroom.name,
        subjectCode: m.subject.code,
        subjectName: m.subject.name,
      })),
    });
  } catch (err) {
    return jsonError(err);
  }
}

