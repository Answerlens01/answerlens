import type { RequestHandler } from "express";

import type { Validated } from "../middleware/validate.js";
import type { CreatePlaceholderJobBody } from "../schemas/placeholder-job.schemas.js";
import type { PlaceholderJobService } from "../services/placeholder-job.service.js";

export function createPlaceholderJobController(service: PlaceholderJobService): {
  create: RequestHandler;
  get: RequestHandler;
} {
  return {
    create: async (_req, res) => {
      const { body } = res.locals.validated as Validated;
      const { id } = await service.enqueue(
        res.locals.orgId as string,
        (body as CreatePlaceholderJobBody).message,
      );
      res.status(202).json({ id });
    },
    get: async (_req, res) => {
      const { params } = res.locals.validated as Validated;
      res.json(await service.get(res.locals.orgId as string, (params as { id: string }).id));
    },
  };
}
