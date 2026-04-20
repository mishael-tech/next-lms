import { prisma } from "@/server/db";

export async function getActiveTerm() {
  return await prisma.term.findFirst({
    where: { isActive: true },
    orderBy: { startsAt: "desc" },
    select: {
      id: true,
      name: true,
      feeAmount: true,
      academicSession: { select: { id: true, name: true } },
    },
  });
}

