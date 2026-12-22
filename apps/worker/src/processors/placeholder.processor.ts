import type { Job } from "bullmq";

export type PlaceholderStore = {
  markRunning: (id: string) => Promise<string | null>;
  markDone: (id: string, result: string) => Promise<void>;
  markFailed: (id: string, reason: string) => Promise<void>;
};

export type PlaceholderJobData = { jobId: string };

export function createPlaceholderProcessor(store: PlaceholderStore) {
  return async (job: Job<PlaceholderJobData>): Promise<string> => {
    const { jobId } = job.data;
    const message = await store.markRunning(jobId);
    if (message === null) throw new Error(`placeholder job ${jobId} not found`);

    try {
      const result = `processed: ${message}`;
      await store.markDone(jobId, result);
      return result;
    } catch (error) {
      await store.markFailed(jobId, error instanceof Error ? error.message : String(error));
      throw error;
    }
  };
}
