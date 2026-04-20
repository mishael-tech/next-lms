import { AppError } from "@/server/http/errors";
import type { Role } from "@/generated/prisma/enums";

export function assertRole(role: Role, allowed: Role[]) {
  if (!allowed.includes(role)) {
    throw new AppError({
      status: 403,
      code: "FORBIDDEN",
      message: "You do not have permission to access this resource.",
    });
  }
}

