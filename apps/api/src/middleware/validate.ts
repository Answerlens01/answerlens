import type { RequestHandler } from "express";
import type { z } from "zod";

import { AppError } from "../lib/app-error.js";

type Schemas = { body?: z.ZodType; query?: z.ZodType; params?: z.ZodType };

export type Validated = { body?: unknown; query?: unknown; params?: unknown };

// Express 5 makes req.query read-only, so parsed values go on res.locals.validated.
export function validate(schemas: Schemas): RequestHandler {
  return (req, res, next) => {
    const validated: Validated = {};
    const failures: { location: string; issues: z.core.$ZodIssue[] }[] = [];

    for (const location of ["body", "query", "params"] as const) {
      const schema = schemas[location];
      if (!schema) continue;
      const result = schema.safeParse(req[location]);
      if (result.success) validated[location] = result.data;
      else failures.push({ location, issues: result.error.issues });
    }

    if (failures.length > 0) return next(AppError.validation(failures));
    res.locals.validated = validated;
    next();
  };
}
