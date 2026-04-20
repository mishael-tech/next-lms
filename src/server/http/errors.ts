export class AppError extends Error {
  status: number;
  code: string;
  expose: boolean;

  constructor(params: { status: number; code: string; message: string; expose?: boolean }) {
    super(params.message);
    this.status = params.status;
    this.code = params.code;
    this.expose = params.expose ?? true;
  }
}

export function toHttpError(err: unknown): AppError {
  if (err instanceof AppError) return err;
  return new AppError({
    status: 500,
    code: "INTERNAL_SERVER_ERROR",
    message: "Something went wrong.",
    expose: false,
  });
}

