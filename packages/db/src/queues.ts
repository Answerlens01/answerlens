import { Queue, type JobsOptions, type Worker } from "bullmq";
import type { Redis } from "ioredis";

export const QUEUE_NAMES = [
  "tracking",
  "extraction",
  "crawl",
  "rag",
  "reports",
  "alerts",
  "placeholder",
] as const;

export type QueueName = (typeof QUEUE_NAMES)[number];

export const DEAD_LETTER_QUEUE = "dead-letter";

export const DEFAULT_JOB_OPTIONS: JobsOptions = {
  attempts: 5,
  backoff: { type: "exponential", delay: 2000 },
  removeOnComplete: { age: 24 * 3600, count: 1000 },
  removeOnFail: false,
};

export function createQueue(name: QueueName | typeof DEAD_LETTER_QUEUE, connection: Redis): Queue {
  return new Queue(name, { connection, defaultJobOptions: DEFAULT_JOB_OPTIONS });
}

// When a job has used all its attempts, copy it into the dead-letter queue so
// failures stay visible (and can alert) instead of disappearing.
export function attachDeadLetterHandler(worker: Worker, deadLetter: Queue): void {
  worker.on("failed", (job, error) => {
    if (!job) return;
    const attempts = job.opts.attempts ?? 1;
    if (job.attemptsMade < attempts) return;
    void deadLetter.add(
      `${worker.name}:${job.name}`,
      { queue: worker.name, data: job.data, failedReason: error.message },
      { attempts: 1 },
    );
  });
}
