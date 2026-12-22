export type LlmErrorKind = "rate_limited" | "outage" | "invalid_output";

export class LlmError extends Error {
  constructor(
    readonly kind: LlmErrorKind,
    message: string,
    options?: { cause?: unknown },
  ) {
    super(message, options);
    this.name = "LlmError";
  }
}

export class RateLimitedError extends LlmError {
  constructor(
    message = "Provider rate limit reached",
    readonly retryAfterMs?: number,
  ) {
    super("rate_limited", message);
    this.name = "RateLimitedError";
  }
}

export class ProviderOutageError extends LlmError {
  constructor(message = "Provider unavailable") {
    super("outage", message);
    this.name = "ProviderOutageError";
  }
}

export class InvalidOutputError extends LlmError {
  constructor(message: string, options?: { cause?: unknown }) {
    super("invalid_output", message, options);
    this.name = "InvalidOutputError";
  }
}

/** Rate limits and outages are worth retrying later; invalid output is not a provider fault. */
export function isRetryable(error: unknown): boolean {
  return error instanceof LlmError && (error.kind === "rate_limited" || error.kind === "outage");
}
