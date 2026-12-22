import { Router } from "express";

import { createPlaceholderJobController } from "../controllers/placeholder-job.controller.js";
import { devOrg } from "../middleware/dev-org.js";
import { validate } from "../middleware/validate.js";
import {
  createPlaceholderJobBody,
  placeholderJobParams,
} from "../schemas/placeholder-job.schemas.js";
import type { PlaceholderJobService } from "../services/placeholder-job.service.js";

// Development-only route that proves API -> queue -> worker -> DB works end to end.
export function createPlaceholderJobRouter(service: PlaceholderJobService): Router {
  const controller = createPlaceholderJobController(service);
  const router = Router();
  router.use(devOrg);
  router.post("/", validate({ body: createPlaceholderJobBody }), controller.create);
  router.get("/:id", validate({ params: placeholderJobParams }), controller.get);
  return router;
}
