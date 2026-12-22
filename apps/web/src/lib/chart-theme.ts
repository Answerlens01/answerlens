// Recharts needs color strings, so charts reference the CSS tokens and follow dark mode.
//
// Chart guidelines:
// - Trend line: one line per provider, stroke width 2, no dots until hover.
// - Per-model split: horizontal bars sorted by value.
// - Every percentage shown with its sample size, for example "80% (12 of 15 samples)",
//   using formatRate() from lib/format.ts.
// - Never rely on color alone: label series directly or in a legend.
export const CHART_COLORS = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
] as const;

export const CHART_AXIS_COLOR = "var(--muted)";
export const CHART_GRID_COLOR = "var(--border)";
