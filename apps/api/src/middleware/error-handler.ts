import type { ErrorRequestHandler, RequestHandler } from "express";
import type { Logger } from "pino";

import type { ApiError } from "@answerlens/shared";

import { AppError } from "../lib/app-error.js";

export const notFoundHandler: RequestHandler = (_req, _res, next) => {
  next(AppError.notFound("Route not found"));
};

// The only place errors become responses. Unknown errors are logged, never sent.
export function createErrorHandler(logger: Logger): ErrorRequestHandler {
  return (error, req, res, next) => {
    if (res.headersSent) return next(error);

    const isBadJson = error instanceof SyntaxError && "body" in error;
    const appError = isBadJson
      ? AppError.validation([{ location: "body", message: "Malformed JSON" }])
      : error;

    if (appError instanceof AppError) {
      const body: ApiError = {
        error: { code: appError.code, message: appError.message, details: appError.details },
      };
      return void res.status(appError.status).json(body);
    }

    logger.error(
      { err: error, requestId: res.locals.requestId, path: req.path },
      "unhandled error",
    );
    const body: ApiError = {
      error: { code: "INTERNAL_ERROR", message: "Internal server error" },
    };
    res.status(500).json(body);
  };
}
