import mongoose, { type InferSchemaType } from "mongoose";

import { createRepository } from "./tenancy/repository.js";

// Placeholder collection that proves API -> queue -> worker -> DB end to end.
// It is the example collection wired through the tenancy layer.
const placeholderJobSchema = new mongoose.Schema(
  {
    orgId: { type: String, required: true, index: true },
    status: { type: String, enum: ["queued", "running", "done", "failed"], default: "queued" },
    message: { type: String, required: true },
    result: { type: String },
  },
  { timestamps: true },
);

export type PlaceholderJobDoc = InferSchemaType<typeof placeholderJobSchema>;

// The raw model stays private to this file: routes, services and workers only get the repository.
const PlaceholderJobModel =
  (mongoose.models.PlaceholderJob as mongoose.Model<PlaceholderJobDoc> | undefined) ??
  mongoose.model<PlaceholderJobDoc>("PlaceholderJob", placeholderJobSchema);

export const placeholderJobRepository = createRepository(PlaceholderJobModel);
