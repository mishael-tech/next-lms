import { z } from "zod";
import { prisma } from "@/server/db";
import { requireApiRole } from "@/server/auth/api-guard";
import { jsonError, jsonOk } from "@/server/http/response";

export const runtime = "nodejs";

const querySchema = z.object({
  paymentId: z.string().optional(),
  termId: z.string().optional(),
  page: z.coerce.number().int().min(1).optional(),
});

export async function GET(req: Request) {
  try {
    await requireApiRole("CASHIER");
    const url = new URL(req.url);
    const parsed = querySchema.parse({
      paymentId: url.searchParams.get("paymentId") ?? undefined,
      termId: url.searchParams.get("termId") ?? undefined,
      page: url.searchParams.get("page") ?? undefined,
    });

    const page = parsed.page ?? 1;
    const take = 50;
    const skip = (page - 1) * take;

    const where = {
      ...(parsed.paymentId ? { paymentId: parsed.paymentId } : {}),
      ...(parsed.termId ? { termId: parsed.termId } : {}),
    };

    const [total, items] = await Promise.all([
      prisma.transaction.count({ where }),
      prisma.transaction.findMany({
        where,
        orderBy: { createdAt: "desc" },
        take,
        skip,
        select: {
          id: true,
          action: true,
          createdAt: true,
          termId: true,
          paymentId: true,
          actor: { select: { email: true, role: true } },
          meta: true,
        },
      }),
    ]);

    return jsonOk({ total, page, pageSize: take, items });
  } catch (err) {
    return jsonError(err);
  }
}

