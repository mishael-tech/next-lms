"use server";

import { z } from "zod";
import { redirect } from "next/navigation";
import { requireRole } from "@/server/auth/require";
import { prisma } from "@/server/db";
import { hashPassword } from "@/server/auth/password";

export type CreateUserState = { error?: string };

const createSchema = z.object({
  email: z.string().email(),
  role: z.enum(["STUDENT", "STAFF", "CASHIER", "ADMIN"]),
  password: z.string().min(8),
  admissionNo: z.string().min(3).optional(),
  staffNo: z.string().min(3).optional(),
  firstName: z.string().min(1).optional(),
  lastName: z.string().min(1).optional(),
});

export async function createUserAction(_: CreateUserState, formData: FormData): Promise<CreateUserState> {
  const session = await requireRole("ADMIN");
  const parsed = createSchema.safeParse({
    email: formData.get("email"),
    role: formData.get("role"),
    password: formData.get("password"),
    admissionNo: (formData.get("admissionNo") as string) || undefined,
    staffNo: (formData.get("staffNo") as string) || undefined,
    firstName: (formData.get("firstName") as string) || undefined,
    lastName: (formData.get("lastName") as string) || undefined,
  });
  if (!parsed.success) return { error: "Invalid form values." };

  const exists = await prisma.user.findUnique({ where: { email: parsed.data.email } });
  if (exists) return { error: "Email already exists." };

  const passwordHash = await hashPassword(parsed.data.password);

  await prisma.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: {
        email: parsed.data.email,
        passwordHash,
        role: parsed.data.role,
      },
      select: { id: true },
    });

    if (parsed.data.role === "STUDENT") {
      if (!parsed.data.admissionNo || !parsed.data.firstName || !parsed.data.lastName) {
        throw new Error("Missing student profile fields");
      }
      await tx.studentProfile.create({
        data: {
          userId: user.id,
          admissionNo: parsed.data.admissionNo,
          firstName: parsed.data.firstName,
          lastName: parsed.data.lastName,
        },
      });
    }
    if (parsed.data.role === "STAFF") {
      if (!parsed.data.staffNo || !parsed.data.firstName || !parsed.data.lastName) {
        throw new Error("Missing staff profile fields");
      }
      await tx.staffProfile.create({
        data: {
          userId: user.id,
          staffNo: parsed.data.staffNo,
          firstName: parsed.data.firstName,
          lastName: parsed.data.lastName,
        },
      });
    }

    await tx.auditLog.create({
      data: { userId: session.userId, action: "ADMIN_USER_CREATED", target: user.id, meta: { email: parsed.data.email, role: parsed.data.role } },
    });
  });

  redirect("/admin/users");
}

export async function toggleUserActiveAction(userId: string) {
  const session = await requireRole("ADMIN");
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { isActive: true } });
  if (!user) return;

  const updated = await prisma.user.update({ where: { id: userId }, data: { isActive: !user.isActive }, select: { isActive: true } });
  await prisma.auditLog.create({ data: { userId: session.userId, action: "ADMIN_USER_TOGGLED", target: userId, meta: { isActive: updated.isActive } } });
  redirect("/admin/users");
}

