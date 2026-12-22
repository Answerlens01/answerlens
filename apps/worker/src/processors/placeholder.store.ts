import { placeholderJobRepository, toOrgId } from "@answerlens/db";

import type { PlaceholderStore } from "./placeholder.processor.js";

export const mongoPlaceholderStore: PlaceholderStore = {
  async markRunning(orgId, id) {
    const doc = await placeholderJobRepository.updateById(toOrgId(orgId), id, {
      status: "running",
    });
    return doc ? doc.message : null;
  },
  async markDone(orgId, id, result) {
    await placeholderJobRepository.updateById(toOrgId(orgId), id, { status: "done", result });
  },
  async markFailed(orgId, id, reason) {
    await placeholderJobRepository.updateById(toOrgId(orgId), id, {
      status: "failed",
      result: reason,
    });
  },
};
