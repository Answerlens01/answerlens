import { describe, expect, it } from "vitest";

import { formatRate } from "./format";

describe("formatRate", () => {
  it("always shows the sample size", () => {
    expect(formatRate({ numerator: 12, denominator: 15, value: 0.8 })).toBe(
      "80% (12 of 15 samples)",
    );
  });

  it("handles no data", () => {
    expect(formatRate({ numerator: 0, denominator: 0, value: null })).toBe("No data yet");
  });
});
