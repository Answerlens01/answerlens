import cors from "cors";
import express, { type Express, type Router } from "express";
import helmet from "helmet";
import { pinoHttp } from "pino-http";
import type { Logger } from "pino";

import { AppError } from "./lib/app-error.js";
import { createErrorHandler, notFoundHandler } from "./middleware/error-handler.js";
import { createRateLimiter, type RateLimitOptions } from "./middleware/rate-limit.js";
import { REQUEST_ID_HEADER, requestId } from "./middleware/request-id.js";
import { createHealthRouter } from "./routes/health.routes.js";
import type { CheckReadiness } from "./services/health.service.js";

export type AppOptions = {
  logger: Logger;
  corsOrigins: string[];
  checkReadiness: CheckReadiness;
  rateLimit?: RateLimitOptions;
  /** Extra routers mounted under /api/v1 by path. */
  v1Routes?: Record<string, Router>;
  /** Anything mounted outside /api/v1, for example the dev queue dashboard. */
  mount?: (app: Express) => void;
};

export function createApp(options: AppOptions): Express {
  const { logger, corsOrigins, checkReadiness, rateLimit, v1Routes = {}, mount } = options;
  const app = express();

  app.disable("x-powered-by");
  app.use(requestId);
  app.use(
    pinoHttp({
      logger,
      genReqId: (_req, res) => String(res.locals.requestId ?? res.getHeader(REQUEST_ID_HEADER)),
    }),
  );
  app.use(helmet());
  app.use(
    cors({
      credentials: true,
      origin: (origin, callback) => {
        if (!origin || corsOrigins.includes(origin)) return callback(null, true);
        callback(new AppError("FORBIDDEN", 403, "Origin not allowed"));
      },
    }),
  );
  app.use(createRateLimiter(rateLimit ?? { windowMs: 15 * 60 * 1000, limit: 300 }));
  app.use(express.json({ limit: "1mb" }));

  mount?.(app);
  app.use(createHealthRouter(checkReadiness));
  for (const [path, router] of Object.entries(v1Routes)) app.use(`/api/v1/${path}`, router);

  app.use(notFoundHandler);
  app.use(createErrorHandler(logger));
  return app;
}
