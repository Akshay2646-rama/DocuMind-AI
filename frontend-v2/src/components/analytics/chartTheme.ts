/**
 * Chart colours read the same CSS variables as the rest of the app,
 * so the charts follow dark and light mode automatically.
 */
export const chart = {
  accent: "hsl(var(--accent))",
  grid: "hsl(var(--border))",
  axis: "hsl(var(--muted))",
  surface: "hsl(var(--surface))",
  cursor: "hsl(var(--surface-2))",
};

export const axisProps = {
  stroke: chart.axis,
  tickLine: false,
  axisLine: false,
  fontSize: 12,
} as const;
