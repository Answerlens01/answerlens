import { Router } from "express";
import { pino } from "pino";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { z } from "zod";

import { apiErrorSchema } from "@answerlens/shared";

import { createApp, type AppOptions } from "./app.js";
import { AppError } from "./lib/app-error.js";
import { validate } from "./middleware/validate.js";

const logger = pino({ level: "silent" });

function buildApp(overrides: Partial<AppOptions> = {}) {
  const probe = Router();
  probe.post("/echo", validate({ body: z.object({ name: z.string().min(2) }) }), (_req, res) => {
    res.json(res.locals.validated);
  });
  probe.get("/boom", () => {
    throw new Error("secret internal detail");
  });
  probe.get("/forbidden", () => {
    throw new AppError("FORBIDDEN", 403, "Nope");
  });

  return createApp({
    logger,
    corsOrigins: ["http://localhost:3000"],
    checkReadiness: async () => ({ mongo: true, redis: true }),
    v1Routes: { probe },
    ...overrides,
  });
}

describe("api skeleton", () => {
  it("GET /health returns ok with a request id header", async () => {
    const res = await request(buildApp()).get("/health");
    expect(res.status).toBe(200);
    expect(res.body.status).toBe("ok");
    expect(res.headers["x-request-id"]).toBeTruthy();
  });

  it("keeps a valid incoming request id", async () => {
    const res = await request(buildApp()).get("/health").set("x-request-id", "abc12345-test");
    expect(res.headers["x-request-id"]).toBe("abc12345-test");
  });

  it("GET /ready is 200 when dependencies are up", async () => {
    const res = await request(buildApp()).get("/ready");
    expect(res.status).toBe(200);
    expect(res.body.checks).toEqual({ mongo: true, redis: true });
  });

  it("GET /ready is 503 in the shared error shape when a dependency is down", async () => {
    const app = buildApp({ checkReadiness: async () => ({ mongo: true, redis: false }) });
    const res = await request(app).get("/ready");
    expect(res.status).toBe(503);
    expect(apiErrorSchema.safeParse(res.body).success).toBe(true);
    expect(res.body.error.details).toEqual({ mongo: true, redis: false });
  });

  it("returns a 404 in the shared error shape", async () => {
    const res = await request(buildApp()).get("/nope");
    expect(res.status).toBe(404);
    expect(apiErrorSchema.parse(res.body).error.code).toBe("NOT_FOUND");
  });

  it("rejects an invalid body with VALIDATION_ERROR and issue details", async () => {
    const res = await request(buildApp()).post("/api/v1/probe/echo").send({ name: "x" });
    expect(res.status).toBe(400);
    const body = apiErrorSchema.parse(res.body);
    expect(body.error.code).toBe("VALIDATION_ERROR");
    expect(JSON.stringify(body.error.details)).toContain("name");
  });

  it("passes a valid body through validation", async () => {
    const res = await request(buildApp()).post("/api/v1/probe/echo").send({ name: "Acme" });
    expect(res.status).toBe(200);
    expect(res.body.body).toEqual({ name: "Acme" });
  });

  it("returns VALIDATION_ERROR for malformed JSON", async () => {
    const res = await request(buildApp())
      .post("/api/v1/probe/echo")
      .set("content-type", "application/json")
      .send("{bad");
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("never leaks internal error details", async () => {
    const res = await request(buildApp()).get("/api/v1/probe/boom");
    expect(res.status).toBe(500);
    expect(res.body.error).toEqual({ code: "INTERNAL_ERROR", message: "Internal server error" });
    expect(JSON.stringify(res.body)).not.toContain("secret");
  });

  it("maps AppError to its status and code", async () => {
    const res = await request(buildApp()).get("/api/v1/probe/forbidden");
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe("FORBIDDEN");
  });

  it("sets security headers", async () => {
    const res = await request(buildApp()).get("/health");
    expect(res.headers["x-content-type-options"]).toBe("nosniff");
    expect(res.headers["x-powered-by"]).toBeUndefined();
  });

  it("allows only listed CORS origins", async () => {
    const app = buildApp();
    const allowed = await request(app).get("/health").set("origin", "http://localhost:3000");
    expect(allowed.headers["access-control-allow-origin"]).toBe("http://localhost:3000");
    const blocked = await request(app).get("/health").set("origin", "https://evil.test");
    expect(blocked.status).toBe(403);
    expect(blocked.body.error.code).toBe("FORBIDDEN");
  });

  it("rate limits with RATE_LIMITED", async () => {
    const app = buildApp({ rateLimit: { windowMs: 60_000, limit: 2 } });
    await request(app).get("/health");
    await request(app).get("/health");
    const res = await request(app).get("/health");
    expect(res.status).toBe(429);
    expect(res.body.error.code).toBe("RATE_LIMITED");
  });
});
