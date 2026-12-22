import { describe, expect, it } from "vitest";

import { ConfigError, loadConfig } from "./load-config.js";

const validEnv = {
  MONGODB_URI: "mongodb+srv://user:pass@cluster.example.mongodb.net/answerlens",
  REDIS_URL: "rediss://default:pass@redis.example.com:6379",
  JWT_ACCESS_SECRET: "a".repeat(32),
  JWT_REFRESH_SECRET: "b".repeat(32),
  JUDGE_PROVIDER: "gemini",
  JUDGE_MODEL: "judge-model-from-env",
  EMBEDDING_MODEL: "embedding-model-from-env",
  EMBEDDING_DIM: "768",
};

describe("loadConfig", () => {
  it("parses a valid env and applies defaults", () => {
    const config = loadConfig(validEnv);
    expect(config.EMBEDDING_DIM).toBe(768);
    expect(config.API_PORT).toBe(4000);
    expect(config.CORS_ORIGINS).toEqual(["http://localhost:3000"]);
    expect(config.RAW_RESPONSE_RETENTION_DAYS).toBe(30);
  });

  it("treats empty values as unset", () => {
    const config = loadConfig({ ...validEnv, GEMINI_API_KEY: "", OPENAI_API_KEY: "  " });
    expect(config.GEMINI_API_KEY).toBeUndefined();
    expect(config.OPENAI_API_KEY).toBeUndefined();
  });

  it("splits CORS origins", () => {
    const config = loadConfig({ ...validEnv, CORS_ORIGINS: "https://a.test, https://b.test" });
    expect(config.CORS_ORIGINS).toEqual(["https://a.test", "https://b.test"]);
  });

  it("lists every invalid variable in one error", () => {
    let error: unknown;
    try {
      loadConfig({
        ...validEnv,
        MONGODB_URI: "http://nope",
        JWT_ACCESS_SECRET: "short",
        EMBEDDING_DIM: "-1",
      });
    } catch (caught) {
      error = caught;
    }
    expect(error).toBeInstanceOf(ConfigError);
    const variables = (error as ConfigError).issues.map((issue) => issue.variable);
    expect(variables).toEqual(
      expect.arrayContaining(["MONGODB_URI", "JWT_ACCESS_SECRET", "EMBEDDING_DIM"]),
    );
    expect((error as ConfigError).message).toContain("MONGODB_URI");
  });

  it("reports missing required variables", () => {
    expect(() => loadConfig({})).toThrow(ConfigError);
  });

  it("requires a model name whenever a provider key is set", () => {
    expect(() => loadConfig({ ...validEnv, GROQ_API_KEY: "key" })).toThrow(/GROQ_TRACKING_MODEL/);
    expect(() =>
      loadConfig({ ...validEnv, GROQ_API_KEY: "key", GROQ_TRACKING_MODEL: "model-from-env" }),
    ).not.toThrow();
  });
});
