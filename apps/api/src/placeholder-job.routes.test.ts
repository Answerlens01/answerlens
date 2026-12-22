import { pino } from "pino";
import request from "supertest";
import { describe, expect, it, vi } from "vitest";

import type { PlaceholderJobDoc } from "@answerlens/db";

import { createApp } from "./app.js";
import { DEV_ORG_HEADER } from "./middleware/dev-org.js";
import { createPlaceholderJobRouter } from "./routes/placeholder-job.routes.js";
import { createPlaceholderJobService } from "./services/placeholder-job.service.js";
import { expectCrossOrgNotFound } from "./test/cross-org.js";
import { createInMemoryRepository } from "./test/in-memory-repository.js";

function buildApp() {
  const queue = { add: vi.fn().mockResolvedValue(undefined) };
  const service = createPlaceholderJobService(
    queue as never,
    createInMemoryRepository<PlaceholderJobDoc>(),
  );
  const app = createApp({
    logger: pino({ level: "silent" }),
    corsOrigins: [],
    checkReadiness: async () => ({ mongo: true, redis: true }),
    v1Routes: { "dev/placeholder-jobs": createPlaceholderJobRouter(service) },
  });
  return { app, queue };
}

describe("placeholder job routes", () => {
  it("enqueues a job scoped to the caller's org", async () => {
    const { app, queue } = buildApp();
    const res = await request(app)
      .post("/api/v1/dev/placeholder-jobs")
      .set(DEV_ORG_HEADER, "org-a")
      .send({ message: "hello" });
    expect(res.status).toBe(202);
    expect(queue.add).toHaveBeenCalledWith(
      "echo",
      { jobId: res.body.id, orgId: "org-a" },
      { jobId: res.body.id },
    );
  });

  it("rejects an invalid id with VALIDATION_ERROR", async () => {
    const { app } = buildApp();
    const res = await request(app).get("/api/v1/dev/placeholder-jobs/not-an-id");
    expect(res.status).toBe(400);
  });

  it("tenant isolation: org B gets 404 for org A's job", async () => {
    const { app } = buildApp();
    await expectCrossOrgNotFound({
      createAs: async (orgId) => {
        const res = await request(app)
          .post("/api/v1/dev/placeholder-jobs")
          .set(DEV_ORG_HEADER, orgId)
          .send({ message: "secret" });
        return res.body.id as string;
      },
      requestAs: (orgId, id) =>
        request(app).get(`/api/v1/dev/placeholder-jobs/${id}`).set(DEV_ORG_HEADER, orgId),
    });
  });
});
