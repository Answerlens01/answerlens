import type { Metric } from "@answerlens/shared";

// A percentage never appears without its sample size (PLAN.md section 1.2).
export function formatRate(metric: Metric): string {
  if (metric.value === null) return "No data yet";
  const percent = Math.round(metric.value * 100);
  return `${percent}% (${metric.numerator} of ${metric.denominator} samples)`;
}
