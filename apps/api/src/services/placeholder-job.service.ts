import type { Queue } from "bullmq";

import { PlaceholderJobModel } from "@answerlens/db";

import { AppError } from "../lib/app-error.js";

const DEV_ORG_ID = "dev";

export function createPlaceholderJobService(queue: Queue) {
  return {
    async enqueue(message: string): Promise<{ id: string }> {
      const doc = await PlaceholderJobModel.create({ orgId: DEV_ORG_ID, message });
      const id = String(doc._id);
      await queue.add("echo", { jobId: id }, { jobId: id });
      return { id };
    },

    async get(id: string): Promise<{ id: string; status: string; result?: string | null }> {
      const doc = await PlaceholderJobModel.findOne({ _id: id, orgId: DEV_ORG_ID }).lean();
      if (!doc) throw AppError.notFound("Job not found");
      return { id, status: doc.status, result: doc.result };
    },
  };
}
