import { rateLimit } from "express-rate-limit";

import { AppError } from "../lib/app-error.js";

export type RateLimitOptions = { windowMs: number; limit: number };

export function createRateLimiter({ windowMs, limit }: RateLimitOptions) {
  return rateLimit({
    windowMs,
    limit,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    handler: (_req, _res, next) => next(new AppError("RATE_LIMITED", 429, "Too many requests")),
  });
}
