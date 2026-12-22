import type { ErrorCode } from "@answerlens/shared";

export class AppError extends Error {
  constructor(
    readonly code: ErrorCode,
    readonly status: number,
    message: string,
    readonly details?: unknown,
  ) {
    super(message);
    this.name = "AppError";
  }

  static notFound(message = "Resource not found"): AppError {
    return new AppError("NOT_FOUND", 404, message);
  }

  static validation(details: unknown): AppError {
    return new AppError("VALIDATION_ERROR", 400, "Request validation failed", details);
  }
}
