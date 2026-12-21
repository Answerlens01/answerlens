import { Router } from "express";

import { createReadyHandler, health } from "../controllers/health.controller.js";
import type { CheckReadiness } from "../services/health.service.js";

export function createHealthRouter(checkReadiness: CheckReadiness): Router {
  const router = Router();
  router.get("/health", health);
  router.get("/ready", createReadyHandler(checkReadiness));
  return router;
}
