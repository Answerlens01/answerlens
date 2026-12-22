import mongoose from "mongoose";

export type ConnectMongoOptions = {
  retries?: number;
  retryDelayMs?: number;
};

const sleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

export async function connectMongo(
  uri: string,
  { retries = 5, retryDelayMs = 1000 }: ConnectMongoOptions = {},
): Promise<typeof mongoose> {
  for (let attempt = 0; ; attempt += 1) {
    try {
      return await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
    } catch (error) {
      if (attempt >= retries) throw error;
      await sleep(retryDelayMs * 2 ** attempt);
    }
  }
}

export async function closeMongo(): Promise<void> {
  await mongoose.disconnect();
}

export async function isMongoReady(): Promise<boolean> {
  if (mongoose.connection.readyState !== 1 || !mongoose.connection.db) return false;
  try {
    await mongoose.connection.db.admin().ping();
    return true;
  } catch {
    return false;
  }
}
