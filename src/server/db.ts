import { PrismaClient } from "@/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";

declare global {
  var prisma: PrismaClient | undefined;
  var pgPool: Pool | undefined;
}

const pool =
  global.pgPool ??
  new Pool({
    connectionString: process.env.DATABASE_URL,
    max: 10,
  });

if (process.env.NODE_ENV !== "production") global.pgPool = pool;

const adapter = new PrismaPg(pool);

export const prisma =
  global.prisma ??
  new PrismaClient({
    adapter,
    log:
      process.env.NODE_ENV === "development"
        ? ["query", "error", "warn"]
        : ["error", "warn"],
  });

if (process.env.NODE_ENV !== "production") global.prisma = prisma;

// Dev-time guard: if you see this, Prisma Client is stale (run `prisma generate` and restart).
if (process.env.NODE_ENV !== "production") {
  const maybeAny = prisma as unknown as { submission?: unknown };
  if (!("submission" in maybeAny)) {
    throw new Error(
      "Prisma Client is missing `submission` delegate. Run `npx prisma generate` and restart `npm run dev`.",
    );
  }
}

