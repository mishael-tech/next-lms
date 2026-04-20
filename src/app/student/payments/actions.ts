"use server";

import { z } from "zod";
import { redirect } from "next/navigation";
import { nanoid } from "nanoid";
import { requireRole } from "@/server/auth/require";
import { prisma } from "@/server/db";
import { getActiveTerm } from "@/server/academics/activeTerm";
import { saveUpload } from "@/server/uploads/save";

export type PaymentActionState = { error?: string };

const schema = z.object({
  amount: z.coerce.number().int().positive(),
});

export async function submitPaymentAction(
  _: PaymentActionState,
  formData: FormData,
): Promise<PaymentActionState> {
  const session = await requireRole("STUDENT");
  const term = await getActiveTerm();
  if (!term) return { error: "No active term configured." };

  const student = await prisma.studentProfile.findUnique({ where: { userId: session.userId }, select: { id: true } });
  if (!student) return { error: "Student profile missing." };

  const parsed = schema.safeParse({ amount: formData.get("amount") });
  if (!parsed.success) return { error: "Enter a valid amount." };

  const proof = formData.get("proof");
  if (!(proof instanceof File) || proof.size === 0) return { error: "Upload proof of payment (image)." };

  const saved = await saveUpload(proof).catch(() => null);
  if (!saved) return { error: "Could not save upload. Please try again." };

  const reference = `PAY-${nanoid(10)}`;

  await prisma.$transaction(async (tx) => {
    const payment = await tx.payment.create({
      data: {
        studentId: student.id,
        termId: term.id,
        amount: parsed.data.amount,
        status: "PENDING",
        proofUrl: saved.urlPath,
        reference,
      },
      select: { id: true },
    });

    await tx.transaction.create({
      data: {
        termId: term.id,
        paymentId: payment.id,
        actorId: session.userId,
        action: "PAYMENT_SUBMITTED",
        meta: { reference },
      },
    });
  });

  redirect("/student/payments");
}

