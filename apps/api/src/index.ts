import type { Server } from "node:http";

import { ExpressAdapter } from "@bull-board/express";
import { createBullBoard } from "@bull-board/api";
import { BullMQAdapter } from "@bull-board/api/bullMQAdapter";

import { loadConfig, loadDotenv } from "@answerlens/config";
import {
  closeMongo,
  connectMongo,
  createQueue,
  createRedis,
  isMongoReady,
  isRedisReady,
} from "@answerlens/db";

import { createApp } from "./app.js";
import { createLogger } from "./lib/logger.js";
import { createPlaceholderJobRouter } from "./routes/placeholder-job.routes.js";
import { createPlaceholderJobService } from "./services/placeholder-job.service.js";

async function main(): Promise<void> {
  loadDotenv();
  const config = loadConfig();
  const logger = createLogger(config.LOG_LEVEL);

  await connectMongo(config.MONGODB_URI);
  const redis = createRedis(config.REDIS_URL);
  const placeholderQueue = createQueue("placeholder", redis);
  const isDev = config.NODE_ENV !== "production";

  const app = createApp({
    logger,
    corsOrigins: config.CORS_ORIGINS,
    checkReadiness: async () => ({ mongo: await isMongoReady(), redis: await isRedisReady(redis) }),
    v1Routes: isDev
      ? {
          "dev/placeholder-jobs": createPlaceholderJobRouter(
            createPlaceholderJobService(placeholderQueue),
          ),
        }
      : {},
    mount: (expressApp) => {
      if (!isDev) return;
      const adapter = new ExpressAdapter();
      adapter.setBasePath("/admin/queues");
      createBullBoard({ queues: [new BullMQAdapter(placeholderQueue)], serverAdapter: adapter });
      expressApp.use("/admin/queues", adapter.getRouter());
    },
  });

  const server: Server = app.listen(config.API_PORT, () => {
    logger.info({ port: config.API_PORT }, "api listening");
  });

  let shuttingDown = false;
  const shutdown = async (signal: string): Promise<void> => {
    if (shuttingDown) return;
    shuttingDown = true;
    logger.info({ signal }, "shutting down");
    const force = setTimeout(() => process.exit(1), 10_000);
    force.unref();
    await new Promise<void>((resolve) => server.close(() => resolve()));
    await placeholderQueue.close();
    await redis.quit();
    await closeMongo();
    process.exit(0);
  };
  process.on("SIGINT", () => void shutdown("SIGINT"));
  process.on("SIGTERM", () => void shutdown("SIGTERM"));
}

main().catch((error: unknown) => {
  // The logger may not exist yet if config failed to load.
  process.stderr.write(
    `${error instanceof Error ? (error.stack ?? error.message) : String(error)}\n`,
  );
  process.exit(1);
});
