import type { RequestHandler } from "express";

import type { createPlaceholderJobService } from "../services/placeholder-job.service.js";
import type { CreatePlaceholderJobBody } from "../schemas/placeholder-job.schemas.js";
import type { Validated } from "../middleware/validate.js";

type Service = ReturnType<typeof createPlaceholderJobService>;

export function createPlaceholderJobController(service: Service): {
  create: RequestHandler;
  get: RequestHandler;
} {
  return {
    create: async (_req, res) => {
      const { body } = res.locals.validated as Validated;
      const { id } = await service.enqueue((body as CreatePlaceholderJobBody).message);
      res.status(202).json({ id });
    },
    get: async (_req, res) => {
      const { params } = res.locals.validated as Validated;
      res.json(await service.get((params as { id: string }).id));
    },
  };
}
