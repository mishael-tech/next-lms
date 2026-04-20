"use server";

import { z } from "zod";
import { redirect } from "next/navigation";
import { nanoid } from "nanoid";
import { prisma } from "@/server/db";
import { hashPassword, verifyPassword } from "@/server/auth/password";
import { setAuthCookie, clearAuthCookie } from "@/server/auth/cookies";
import { signAuthToken } from "@/server/auth/jwt";

export type AuthActionState = { error?: string };

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
});

export async function loginAction(_: AuthActionState, formData: FormData): Promise<AuthActionState> {
  const parsed = loginSchema.safeParse({
    email: String(formData.get("email") ?? ""),
    password: String(formData.get("password") ?? ""),
  });
  if (!parsed.success) return { error: "Enter a valid email and password (8+ chars)." };

  const user = await prisma.user.findUnique({ where: { email: parsed.data.email } });
  if (!user || !user.isActive) return { error: "Invalid credentials." };

  const ok = await verifyPassword(parsed.data.password, user.passwordHash);
  if (!ok) return { error: "Invalid credentials." };

  const token = await signAuthToken({ sub: user.id, role: user.role, sid: nanoid() });
  await setAuthCookie(token);

  redirect(`/${user.role.toLowerCase()}`);
}

const registerStudentSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  admissionNo: z.string().min(3),
  firstName: z.string().min(1),
  lastName: z.string().min(1),
});

export async function registerStudentAction(
  _: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const parsed = registerStudentSchema.safeParse({
    email: String(formData.get("email") ?? ""),
    password: String(formData.get("password") ?? ""),
    admissionNo: String(formData.get("admissionNo") ?? ""),
    firstName: String(formData.get("firstName") ?? ""),
    lastName: String(formData.get("lastName") ?? ""),
  });
  if (!parsed.success) return { error: "Please fill all fields (password 8+ chars)." };

  const existing = await prisma.user.findUnique({ where: { email: parsed.data.email } });
  if (existing) return { error: "Email already in use." };

  const passwordHash = await hashPassword(parsed.data.password);

  const user = await prisma.user.create({
    data: {
      email: parsed.data.email,
      passwordHash,
      role: "STUDENT",
      studentProfile: {
        create: {
          admissionNo: parsed.data.admissionNo,
          firstName: parsed.data.firstName,
          lastName: parsed.data.lastName,
        },
      },
    },
  });

  const token = await signAuthToken({ sub: user.id, role: user.role, sid: nanoid() });
  await setAuthCookie(token);

  redirect("/student");
}

export async function logoutAction() {
  await clearAuthCookie();
  redirect("/login");
}

