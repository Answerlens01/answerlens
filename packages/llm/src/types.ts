export type LlmRequest = {
  prompt: string;
  /** Always supplied by config, never hardcoded. */
  model: string;
  system?: string;
  searchEnabled: boolean;
};

export type LlmCitation = { url: string; title?: string };

export type LlmUsage = { inputTokens: number; outputTokens: number };

export type LlmResponse = {
  text: string;
  citations: LlmCitation[];
  usage: LlmUsage;
  latencyMs: number;
  /** Whether search or grounding was actually on for this call. */
  searchEnabled: boolean;
  /** Provider payload kept for debugging and the run explorer. */
  raw: unknown;
};

export type LlmProvider = {
  readonly name: string;
  generate(request: LlmRequest): Promise<LlmResponse>;
};
