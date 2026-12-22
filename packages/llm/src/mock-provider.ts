import { ProviderOutageError, RateLimitedError } from "./errors.js";
import type { LlmCitation, LlmProvider, LlmRequest, LlmResponse } from "./types.js";

export type MockFixture = {
  /** Matches when the prompt contains this text, or the pattern matches. */
  match: string | RegExp;
  text: string;
  citations?: LlmCitation[];
};

export type MockFailure = "rate_limited" | "outage";

export type MockProviderOptions = {
  name?: string;
  fixtures?: MockFixture[];
  fallbackText?: string;
};

// Deterministic provider for tests: the same prompt always gives the same answer,
// and failures can be injected. Tests never spend real tokens.
export class MockProvider implements LlmProvider {
  readonly name: string;
  readonly calls: LlmRequest[] = [];
  private readonly fixtures: MockFixture[];
  private readonly fallbackText: string;
  private readonly queuedFailures: MockFailure[] = [];

  constructor({
    name = "mock",
    fixtures = [],
    fallbackText = "No relevant answer.",
  }: MockProviderOptions = {}) {
    this.name = name;
    this.fixtures = fixtures;
    this.fallbackText = fallbackText;
  }

  /** The next `times` calls fail with the given error, then calls succeed again. */
  failNext(kind: MockFailure, times = 1): this {
    for (let i = 0; i < times; i += 1) this.queuedFailures.push(kind);
    return this;
  }

  async generate(request: LlmRequest): Promise<LlmResponse> {
    this.calls.push(request);

    const failure = this.queuedFailures.shift();
    if (failure === "rate_limited") throw new RateLimitedError("Mock rate limit (429)", 1000);
    if (failure === "outage") throw new ProviderOutageError("Mock provider outage");

    const fixture = this.fixtures.find(({ match }) =>
      typeof match === "string" ? request.prompt.includes(match) : match.test(request.prompt),
    );
    const text = fixture?.text ?? this.fallbackText;
    const citations = request.searchEnabled ? (fixture?.citations ?? []) : [];

    return {
      text,
      citations,
      usage: {
        inputTokens: Math.ceil(request.prompt.length / 4),
        outputTokens: Math.ceil(text.length / 4),
      },
      latencyMs: 0,
      searchEnabled: request.searchEnabled,
      raw: { mock: true, model: request.model },
    };
  }
}
