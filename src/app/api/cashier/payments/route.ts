import { z } from "zod";
import { prisma } from "@/server/db";
import { requireApiRole } from "@/server/auth/api-guard";
import { jsonError, jsonOk } from "@/server/http/response";

export const runtime = "nodejs";

const querySchema = z.object({
  status: z.enum(["PENDING", "APPROVED", "REJECTED", "ALL"]).optional(),
  q: z.string().optional(),
  page: z.coerce.number().int().min(1).optional(),
});

export async function GET(req: Request) {
  try {
    await requireApiRole("CASHIER");
    const url = new URL(req.url);
    const parsed = querySchema.parse({
      status: url.searchParams.get("status") ?? undefined,
      q: url.searchParams.get("q") ?? undefined,
      page: url.searchParams.get("page") ?? undefined,
    });

    const page = parsed.page ?? 1;
    const take = 25;
    const skip = (page - 1) * take;
    const status = parsed.status ?? "ALL";
    const q = (parsed.q ?? "").trim();

    const where = {
      ...(status !== "ALL" ? { status } : {}),
      ...(q
        ? {
            OR: [
              { reference: { contains: q, mode: "insensitive" as const } },
              { student: { admissionNo: { contains: q, mode: "insensitive" as const } } },
              { student: { firstName: { contains: q, mode: "insensitive" as const } } },
              { student: { lastName: { contains: q, mode: "insensitive" as const } } },
            ],
          }
        : {}),
    };

    const [total, items] = await Promise.all([
      prisma.payment.count({ where }),
      prisma.payment.findMany({
        where,
        orderBy: { createdAt: "desc" },
        take,
        skip,
        select: {
          id: true,
          amount: true,
          status: true,
          reference: true,
          proofUrl: true,
          notes: true,
          createdAt: true,
          reviewedAt: true,
          reviewedBy: { select: { email: true } },
          student: { select: { admissionNo: true, firstName: true, lastName: true } },
          term: { select: { name: true, academicSession: { select: { name: true } } } },
        },
      }),
    ]);

    return jsonOk({ total, page, pageSize: take, items });
  } catch (err) {
    return jsonError(err);
  }
}

