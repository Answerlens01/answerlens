import { describe, expect, it } from "vitest";

import {
  averagePosition,
  citationRate,
  mentionRate,
  sentimentScore,
  shareOfVoice,
} from "./metrics.js";

describe("metrics", () => {
  it("mentionRate keeps numerator and denominator", () => {
    expect(mentionRate(12, 15)).toEqual({ numerator: 12, denominator: 15, value: 0.8 });
  });

  it("returns a null value when there are no samples", () => {
    expect(mentionRate(0, 0).value).toBeNull();
    expect(averagePosition([]).value).toBeNull();
    expect(sentimentScore([]).value).toBeNull();
  });

  it("shareOfVoice divides by brand plus competitor mentions", () => {
    expect(shareOfVoice(3, 9)).toEqual({ numerator: 3, denominator: 12, value: 0.25 });
    expect(shareOfVoice(0, 0).value).toBeNull();
  });

  it("citationRate", () => {
    expect(citationRate(2, 8).value).toBe(0.25);
  });

  it("averagePosition is the mean rank", () => {
    expect(averagePosition([1, 2, 3])).toEqual({ numerator: 6, denominator: 3, value: 2 });
  });

  it("sentimentScore is the mean and rejects out-of-range scores", () => {
    expect(sentimentScore([1, -1, 0.5]).value).toBeCloseTo(0.1667, 3);
    expect(() => sentimentScore([1.5])).toThrow(RangeError);
  });
});
