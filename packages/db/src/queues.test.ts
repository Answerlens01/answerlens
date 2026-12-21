import { describe, expect, it } from "vitest";

import { DEFAULT_JOB_OPTIONS, QUEUE_NAMES } from "./queues.js";

describe("queue setup", () => {
  it("reserves the planned queue names", () => {
    for (const name of ["tracking", "extraction", "crawl", "rag", "reports", "alerts"]) {
      expect(QUEUE_NAMES).toContain(name);
    }
  });

  it("retries with exponential backoff and keeps failed jobs", () => {
    expect(DEFAULT_JOB_OPTIONS.attempts).toBeGreaterThan(1);
    expect(DEFAULT_JOB_OPTIONS.backoff).toMatchObject({ type: "exponential" });
    expect(DEFAULT_JOB_OPTIONS.removeOnFail).toBe(false);
  });
});
