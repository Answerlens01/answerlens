import type { RequestHandler } from "express";

import { AppError } from "../lib/app-error.js";
import { isReady, type CheckReadiness } from "../services/health.service.js";

export const health: RequestHandler = (_req, res) => {
  res.json({ status: "ok", uptimeSeconds: Math.round(process.uptime()) });
};

export function createReadyHandler(checkReadiness: CheckReadiness): RequestHandler {
  return async (_req, res) => {
    const checks = await checkReadiness();
    if (!isReady(checks)) {
      throw new AppError("INTERNAL_ERROR", 503, "Service not ready", checks);
    }
    res.json({ status: "ready", checks });
  };
}
