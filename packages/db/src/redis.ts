import { Redis } from "ioredis";

// Redis Cloud free allows about 30 connections, so apps share one connection per role.
// BullMQ requires maxRetriesPerRequest to be null on connections used by workers.
export function createRedis(url: string): Redis {
  return new Redis(url, { maxRetriesPerRequest: null, enableReadyCheck: true });
}

export async function isRedisReady(redis: Redis): Promise<boolean> {
  try {
    return (await redis.ping()) === "PONG";
  } catch {
    return false;
  }
}
