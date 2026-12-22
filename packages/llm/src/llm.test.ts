import { describe, expect, it } from "vitest";
import { z } from "zod";

import {
  InvalidOutputError,
  MENTION_FIXTURES,
  MockProvider,
  ProviderOutageError,
  RateLimitedError,
  extractJson,
  generateStructured,
  isRetryable,
} from "./index.js";

const request = {
  prompt: "What are the best running shoes?",
  model: "test-model",
  searchEnabled: true,
};
const verdict = z.object({
  brandMentioned: z.boolean(),
  position: z.number(),
  sentiment: z.number(),
});

describe("MockProvider", () => {
  it("is deterministic for the same prompt", async () => {
    const provider = new MockProvider({ fixtures: MENTION_FIXTURES });
    const [a, b] = [await provider.generate(request), await provider.generate(request)];
    expect(a.text).toBe(b.text);
    expect(a.text).toContain("Acme Runners");
    expect(a.usage.outputTokens).toBeGreaterThan(0);
  });

  it("returns citations only when search is enabled", async () => {
    const provider = new MockProvider({ fixtures: MENTION_FIXTURES });
    expect((await provider.generate(request)).citations.length).toBeGreaterThan(0);
    const off = await provider.generate({ ...request, searchEnabled: false });
    expect(off.citations).toEqual([]);
    expect(off.searchEnabled).toBe(false);
  });

  it("injects a 429 and an outage, then recovers", async () => {
    const provider = new MockProvider({ fixtures: MENTION_FIXTURES })
      .failNext("rate_limited")
      .failNext("outage");
    await expect(provider.generate(request)).rejects.toBeInstanceOf(RateLimitedError);
    await expect(provider.generate(request)).rejects.toBeInstanceOf(ProviderOutageError);
    await expect(provider.generate(request)).resolves.toBeDefined();
  });

  it("records calls so tests can assert on them", async () => {
    const provider = new MockProvider();
    await provider.generate(request);
    expect(provider.calls).toHaveLength(1);
  });
});

describe("errors", () => {
  it("treats rate limits and outages as retryable but not invalid output", () => {
    expect(isRetryable(new RateLimitedError())).toBe(true);
    expect(isRetryable(new ProviderOutageError())).toBe(true);
    expect(isRetryable(new InvalidOutputError("x"))).toBe(false);
    expect(isRetryable(new Error("x"))).toBe(false);
  });
});

describe("structured output", () => {
  const provider = () => new MockProvider({ fixtures: MENTION_FIXTURES });

  it("extracts JSON from a fenced block", () => {
    expect(extractJson('text\n```json\n{"a":1}\n```')).toEqual({ a: 1 });
    expect(extractJson('Sure: {"a":1} done')).toEqual({ a: 1 });
  });

  it("returns validated data", async () => {
    const result = await generateStructured(
      provider(),
      { ...request, prompt: "return json" },
      verdict,
    );
    expect(result.data).toEqual({ brandMentioned: true, position: 1, sentiment: 0.8 });
    expect(result.attempts).toBe(1);
  });

  it("retries invalid output once, then throws InvalidOutputError", async () => {
    const p = provider();
    await expect(
      generateStructured(p, { ...request, prompt: "return broken json" }, verdict),
    ).rejects.toBeInstanceOf(InvalidOutputError);
    expect(p.calls).toHaveLength(2);
  });

  it("rejects JSON that does not match the schema", async () => {
    const p = new MockProvider({ fixtures: [{ match: "x", text: '{"brandMentioned":"yes"}' }] });
    await expect(generateStructured(p, { ...request, prompt: "x" }, verdict)).rejects.toThrow(
      /schema/,
    );
  });

  it("does not swallow provider errors", async () => {
    const p = provider().failNext("rate_limited");
    await expect(
      generateStructured(p, { ...request, prompt: "return json" }, verdict),
    ).rejects.toBeInstanceOf(RateLimitedError);
  });
});
