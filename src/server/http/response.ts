import { NextResponse } from "next/server";
import { toHttpError } from "@/server/http/errors";
import { logger } from "@/server/logger";

export function jsonOk<T>(data: T, init?: ResponseInit) {
  return NextResponse.json({ ok: true, data }, init);
}

export function jsonError(err: unknown) {
  const httpErr = toHttpError(err);
  if (!httpErr.expose) logger.error(err);
  return NextResponse.json(
    { ok: false, error: { code: httpErr.code, message: httpErr.message } },
    { status: httpErr.status },
  );
}

