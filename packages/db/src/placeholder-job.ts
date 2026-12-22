import mongoose, { type InferSchemaType } from "mongoose";

// Placeholder collection that proves API -> queue -> worker -> DB end to end.
// orgId is stored like every other collection (PLAN.md section 6).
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

export const PlaceholderJobModel =
  (mongoose.models.PlaceholderJob as mongoose.Model<PlaceholderJobDoc> | undefined) ??
  mongoose.model<PlaceholderJobDoc>("PlaceholderJob", placeholderJobSchema);
