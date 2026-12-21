import type { Job } from "bullmq";

export type PlaceholderStore = {
  markRunning: (orgId: string, id: string) => Promise<string | null>;
  markDone: (orgId: string, id: string, result: string) => Promise<void>;
  markFailed: (orgId: string, id: string, reason: string) => Promise<void>;
};

export type PlaceholderJobData = { jobId: string; orgId: string };

export function createPlaceholderProcessor(store: PlaceholderStore) {
  return async (job: Job<PlaceholderJobData>): Promise<string> => {
    const { jobId, orgId } = job.data;
    const message = await store.markRunning(orgId, jobId);
    if (message === null) throw new Error(`placeholder job ${jobId} not found`);

    try {
      const result = `processed: ${message}`;
      await store.markDone(orgId, jobId, result);
      return result;
    } catch (error) {
      await store.markFailed(orgId, jobId, error instanceof Error ? error.message : String(error));
      throw error;
    }
  };
}
