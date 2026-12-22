import { PlaceholderJobModel } from "@answerlens/db";

import type { PlaceholderStore } from "./placeholder.processor.js";

export const mongoPlaceholderStore: PlaceholderStore = {
  async markRunning(id) {
    const doc = await PlaceholderJobModel.findByIdAndUpdate(id, { status: "running" }).lean();
    return doc ? doc.message : null;
  },
  async markDone(id, result) {
    await PlaceholderJobModel.findByIdAndUpdate(id, { status: "done", result });
  },
  async markFailed(id, reason) {
    await PlaceholderJobModel.findByIdAndUpdate(id, { status: "failed", result: reason });
  },
};
