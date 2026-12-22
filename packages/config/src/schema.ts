import { z } from "zod";

export const PROVIDERS = [
  "gemini",
  "groq",
  "openrouter",
  "openai",
  "anthropic",
  "perplexity",
] as const;

export type Provider = (typeof PROVIDERS)[number];

const optionalString = z.string().min(1).optional();

const baseSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  API_PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  LOG_LEVEL: z.enum(["fatal", "error", "warn", "info", "debug", "trace"]).default("info"),
  CORS_ORIGINS: z
    .string()
    .default("http://localhost:3000")
    .transform((value) =>
      value
        .split(",")
        .map((origin) => origin.trim())
        .filter(Boolean),
    ),

  MONGODB_URI: z
    .string()
    .regex(/^mongodb(\+srv)?:\/\//, "must start with mongodb:// or mongodb+srv://"),
  REDIS_URL: z.string().regex(/^rediss?:\/\//, "must start with redis:// or rediss://"),

  JWT_ACCESS_SECRET: z.string().min(32, "must be at least 32 characters"),
  JWT_REFRESH_SECRET: z.string().min(32, "must be at least 32 characters"),
  ACCESS_TOKEN_TTL_MINUTES: z.coerce.number().int().positive().default(15),
  REFRESH_TOKEN_TTL_DAYS: z.coerce.number().int().positive().default(30),

  GEMINI_API_KEY: optionalString,
  GROQ_API_KEY: optionalString,
  OPENROUTER_API_KEY: optionalString,
  OPENAI_API_KEY: optionalString,
  ANTHROPIC_API_KEY: optionalString,
  PERPLEXITY_API_KEY: optionalString,

  GEMINI_TRACKING_MODEL: optionalString,
  GROQ_TRACKING_MODEL: optionalString,
  OPENROUTER_TRACKING_MODEL: optionalString,
  OPENAI_TRACKING_MODEL: optionalString,
  ANTHROPIC_TRACKING_MODEL: optionalString,
  PERPLEXITY_TRACKING_MODEL: optionalString,

  JUDGE_PROVIDER: z.enum(PROVIDERS),
  JUDGE_MODEL: z.string().min(1),

  EMBEDDING_MODEL: z.string().min(1),
  EMBEDDING_DIM: z.coerce.number().int().positive(),

  BUDGET_MAX_USD_PER_ORG_MONTH: z.coerce.number().min(0).default(1),
  BUDGET_MAX_REQUESTS_PER_ORG_DAY: z.coerce.number().int().positive().default(500),
  BUDGET_MAX_REQUESTS_PER_PROVIDER_MINUTE: z.coerce.number().int().positive().default(15),

  RAW_RESPONSE_RETENTION_DAYS: z.coerce.number().int().positive().default(30),
});

export const envSchema = baseSchema.superRefine((env, ctx) => {
  for (const provider of PROVIDERS) {
    const keyName = `${provider.toUpperCase()}_API_KEY` as keyof typeof env;
    const modelName = `${provider.toUpperCase()}_TRACKING_MODEL` as keyof typeof env;
    if (env[keyName] && !env[modelName]) {
      ctx.addIssue({
        code: "custom",
        path: [modelName],
        message: `required when ${keyName} is set (model names are never hardcoded)`,
      });
    }
  }
});

export type Config = z.infer<typeof envSchema>;
