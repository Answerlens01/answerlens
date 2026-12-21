import type { z } from "zod";

import { InvalidOutputError } from "./errors.js";
import type { LlmProvider, LlmRequest, LlmResponse } from "./types.js";

export type StructuredResult<T> = { data: T; response: LlmResponse; attempts: number };

// Models often wrap JSON in a markdown fence or add a sentence around it.
export function extractJson(text: string): unknown {
  const fenced = /```(?:json)?\s*([\s\S]*?)```/i.exec(text);
  const candidate = (fenced?.[1] ?? text).trim();
  try {
    return JSON.parse(candidate);
  } catch {
    const start = candidate.search(/[{[]/);
    const end = Math.max(candidate.lastIndexOf("}"), candidate.lastIndexOf("]"));
    if (start === -1 || end <= start) throw new InvalidOutputError("Output contains no JSON");
    try {
      return JSON.parse(candidate.slice(start, end + 1));
    } catch (cause) {
      throw new InvalidOutputError("Output is not valid JSON", { cause });
    }
  }
}

// Validates provider JSON with Zod. Invalid output is retried once, then fails.
// Provider errors (rate limit, outage) pass through untouched for the queue to retry.
export async function generateStructured<S extends z.ZodType>(
  provider: LlmProvider,
  request: LlmRequest,
  schema: S,
  { maxAttempts = 2 }: { maxAttempts?: number } = {},
): Promise<StructuredResult<z.infer<S>>> {
  let lastError: InvalidOutputError | undefined;

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    const response = await provider.generate(request);
    try {
      const parsed = schema.safeParse(extractJson(response.text));
      if (parsed.success) return { data: parsed.data, response, attempts: attempt };
      lastError = new InvalidOutputError(
        `Output does not match the schema: ${parsed.error.issues.map((i) => i.path.join(".") || "(root)").join(", ")}`,
      );
    } catch (error) {
      if (!(error instanceof InvalidOutputError)) throw error;
      lastError = error;
    }
  }

  throw lastError ?? new InvalidOutputError("No output");
}
