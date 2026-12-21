import { Worker } from "bullmq";
import { pino } from "pino";

import { loadConfig, loadDotenv } from "@answerlens/config";
import {
  DEAD_LETTER_QUEUE,
  attachDeadLetterHandler,
  closeMongo,
  connectMongo,
  createQueue,
  createRedis,
} from "@answerlens/db";

import { createPlaceholderProcessor } from "./processors/placeholder.processor.js";
import { mongoPlaceholderStore } from "./processors/placeholder.store.js";

async function main(): Promise<void> {
  loadDotenv();
  const config = loadConfig();
  const logger = pino({ level: config.LOG_LEVEL });

  await connectMongo(config.MONGODB_URI);
  const redis = createRedis(config.REDIS_URL);
  const deadLetter = createQueue(DEAD_LETTER_QUEUE, redis);

  const placeholderWorker = new Worker(
    "placeholder",
    createPlaceholderProcessor(mongoPlaceholderStore),
    { connection: redis, concurrency: 2 },
  );
  attachDeadLetterHandler(placeholderWorker, deadLetter);
  placeholderWorker.on("completed", (job) => logger.info({ jobId: job.id }, "job completed"));
  placeholderWorker.on("failed", (job, error) =>
    logger.warn({ jobId: job?.id, err: error.message }, "job failed"),
  );

  logger.info("worker started");

  let shuttingDown = false;
  const shutdown = async (signal: string): Promise<void> => {
    if (shuttingDown) return;
    shuttingDown = true;
    logger.info({ signal }, "shutting down");
    const force = setTimeout(() => process.exit(1), 10_000);
    force.unref();
    await placeholderWorker.close();
    await deadLetter.close();
    await redis.quit();
    await closeMongo();
    process.exit(0);
  };
  process.on("SIGINT", () => void shutdown("SIGINT"));
  process.on("SIGTERM", () => void shutdown("SIGTERM"));
}

main().catch((error: unknown) => {
  process.stderr.write(
    `${error instanceof Error ? (error.stack ?? error.message) : String(error)}\n`,
  );
  process.exit(1);
});
