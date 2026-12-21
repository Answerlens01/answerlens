import type { Queue } from "bullmq";

import {
  placeholderJobRepository,
  toOrgId,
  type Repository,
  type PlaceholderJobDoc,
} from "@answerlens/db";

import { AppError } from "../lib/app-error.js";

export type PlaceholderJobService = ReturnType<typeof createPlaceholderJobService>;

export function createPlaceholderJobService(
  queue: Pick<Queue, "add">,
  repository: Repository<PlaceholderJobDoc> = placeholderJobRepository,
) {
  return {
    async enqueue(orgId: string, message: string): Promise<{ id: string }> {
      const doc = await repository.create(toOrgId(orgId), { message, status: "queued" });
      const id = String(doc._id);
      await queue.add("echo", { jobId: id, orgId }, { jobId: id });
      return { id };
    },

    // Another org's job is reported as not found, never as forbidden, so ids cannot be probed.
    async get(
      orgId: string,
      id: string,
    ): Promise<{ id: string; status: string; result?: string | null }> {
      const doc = await repository.findById(toOrgId(orgId), id);
      if (!doc) throw AppError.notFound("Job not found");
      return { id, status: doc.status, result: doc.result };
    },
  };
}
