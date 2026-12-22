import { envSchema, type Config } from "./schema.js";

export type ConfigIssue = { variable: string; message: string };

export class ConfigError extends Error {
  readonly issues: ConfigIssue[];

  constructor(issues: ConfigIssue[]) {
    super(
      `Invalid environment configuration:\n${issues
        .map((issue) => `  - ${issue.variable}: ${issue.message}`)
        .join("\n")}`,
    );
    this.name = "ConfigError";
    this.issues = issues;
  }
}

// Empty values such as `GEMINI_API_KEY=` in a .env file mean "not set".
function dropEmpty(env: Record<string, string | undefined>): Record<string, string> {
  const cleaned: Record<string, string> = {};
  for (const [key, value] of Object.entries(env)) {
    if (value !== undefined && value.trim() !== "") cleaned[key] = value;
  }
  return cleaned;
}

export function loadConfig(env: Record<string, string | undefined> = process.env): Config {
  const result = envSchema.safeParse(dropEmpty(env));
  if (result.success) return result.data;

  throw new ConfigError(
    result.error.issues.map((issue) => ({
      variable: issue.path.join(".") || "(root)",
      message: issue.message,
    })),
  );
}
