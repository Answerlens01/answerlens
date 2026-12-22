import { loadConfig, loadDotenv } from "@answerlens/config";
import { closeMongo, connectMongo, createRedis, isMongoReady, isRedisReady } from "@answerlens/db";

// Confirms Atlas and Redis Cloud are reachable. Prints host names only, never credentials.
async function main(): Promise<void> {
  loadDotenv();
  const config = loadConfig();
  let failed = false;

  try {
    await connectMongo(config.MONGODB_URI, { retries: 0 });
    const ok = await isMongoReady();
    console.log(`MongoDB: ${ok ? "ok" : "FAILED"} (${new URL(config.MONGODB_URI).host})`);
    failed ||= !ok;
  } catch (error) {
    console.log(`MongoDB: FAILED (${error instanceof Error ? error.message : String(error)})`);
    failed = true;
  } finally {
    await closeMongo();
  }

  const redis = createRedis(config.REDIS_URL);
  redis.on("error", () => undefined);
  try {
    const ok = await Promise.race([
      isRedisReady(redis),
      new Promise<boolean>((resolve) => setTimeout(() => resolve(false), 8000)),
    ]);
    console.log(`Redis: ${ok ? "ok" : "FAILED"} (${new URL(config.REDIS_URL).host})`);
    failed ||= !ok;
  } finally {
    redis.disconnect();
  }

  process.exit(failed ? 1 : 0);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
