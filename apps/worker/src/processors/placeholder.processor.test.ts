import type { Job } from "bullmq";
import { describe, expect, it, vi } from "vitest";

import { createPlaceholderProcessor, type PlaceholderStore } from "./placeholder.processor.js";

const job = { data: { jobId: "64b7f0c2a1d3e4f5a6b7c8d9", orgId: "org-a" } } as Job<{
  jobId: string;
  orgId: string;
}>;

function fakeStore(overrides: Partial<PlaceholderStore> = {}): PlaceholderStore {
  return {
    markRunning: vi.fn().mockResolvedValue("hello"),
    markDone: vi.fn().mockResolvedValue(undefined),
    markFailed: vi.fn().mockResolvedValue(undefined),
    ...overrides,
  };
}

describe("placeholder processor", () => {
  it("marks the job running, then done with a result", async () => {
    const store = fakeStore();
    const result = await createPlaceholderProcessor(store)(job);
    expect(result).toBe("processed: hello");
    expect(store.markDone).toHaveBeenCalledWith("org-a", job.data.jobId, "processed: hello");
  });

  it("fails when the job record is missing so BullMQ retries it", async () => {
    const store = fakeStore({ markRunning: vi.fn().mockResolvedValue(null) });
    await expect(createPlaceholderProcessor(store)(job)).rejects.toThrow(/not found/);
  });

  it("records the failure reason and rethrows", async () => {
    const store = fakeStore({ markDone: vi.fn().mockRejectedValue(new Error("db down")) });
    await expect(createPlaceholderProcessor(store)(job)).rejects.toThrow("db down");
    expect(store.markFailed).toHaveBeenCalledWith("org-a", job.data.jobId, "db down");
  });
});
