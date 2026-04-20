import { z } from "zod";
import { prisma } from "@/server/db";
import { requireApiRole } from "@/server/auth/api-guard";
import { jsonError, jsonOk } from "@/server/http/response";
import { AppError } from "@/server/http/errors";

export const runtime = "nodejs";

const schema = z.object({
  status: z.enum(["APPROVED", "REJECTED"]),
  notes: z.string().max(500).optional(),
});

export async function PATCH(req: Request, ctx: { params: Promise<{ paymentId: string }> }) {
  try {
    const session = await requireApiRole("CASHIER");
    const { paymentId } = await ctx.params;
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) throw new AppError({ status: 400, code: "VALIDATION_ERROR", message: "Invalid payload." });

    const payment = await prisma.payment.findUnique({ where: { id: paymentId }, select: { id: true, termId: true, status: true } });
    if (!payment) throw new AppError({ status: 404, code: "NOT_FOUND", message: "Payment not found." });
    if (payment.status !== "PENDING") throw new AppError({ status: 400, code: "NOT_PENDING", message: "Only pending payments can be reviewed." });

    const updated = await prisma.$transaction(async (tx) => {
      const p = await tx.payment.update({
        where: { id: paymentId },
        data: {
          status: parsed.data.status,
          notes: parsed.data.notes,
          reviewedById: session.userId,
          reviewedAt: new Date(),
        },
        select: { id: true, status: true },
      });

      await tx.transaction.create({
        data: {
          termId: payment.termId,
          paymentId: payment.id,
          actorId: session.userId,
          action: parsed.data.status === "APPROVED" ? "PAYMENT_APPROVED" : "PAYMENT_REJECTED",
          meta: { notes: parsed.data.notes ?? null },
        },
      });

      return p;
    });

    return jsonOk({ payment: updated });
  } catch (err) {
    return jsonError(err);
  }
}

