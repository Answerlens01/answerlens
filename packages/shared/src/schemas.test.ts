import { describe, expect, it } from "vitest";
import { z } from "zod";

import { apiErrorSchema } from "./errors.js";
import { objectIdSchema } from "./ids.js";
import { cursorPageQuerySchema, pageSchema } from "./pagination.js";

describe("shared schemas", () => {
  it("accepts the standard error shape and rejects the old success envelope", () => {
    expect(
      apiErrorSchema.safeParse({ error: { code: "NOT_FOUND", message: "Brand not found" } })
        .success,
    ).toBe(true);
    expect(apiErrorSchema.safeParse({ success: false, data: null }).success).toBe(false);
    expect(apiErrorSchema.safeParse({ error: { code: "NOPE", message: "x" } }).success).toBe(false);
  });

  it("validates object ids", () => {
    expect(objectIdSchema.safeParse("64b7f0c2a1d3e4f5a6b7c8d9").success).toBe(true);
    expect(objectIdSchema.safeParse("not-an-id").success).toBe(false);
  });

  it("defaults and bounds the page size", () => {
    expect(cursorPageQuerySchema.parse({}).limit).toBe(25);
    expect(cursorPageQuerySchema.parse({ limit: "50" }).limit).toBe(50);
    expect(cursorPageQuerySchema.safeParse({ limit: 500 }).success).toBe(false);
  });

  it("builds typed page schemas", () => {
    const schema = pageSchema(z.object({ id: objectIdSchema }));
    expect(schema.safeParse({ items: [], nextCursor: null }).success).toBe(true);
  });
});
