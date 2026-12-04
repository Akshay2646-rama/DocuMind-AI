import type { ReactNode } from "react";

/** The small card that appears when you hover a point or a bar. */
export function ChartTooltip({ title, children }: { title: ReactNode; children: ReactNode }) {
  return (
    <div className="rounded-md border border-border bg-surface px-3 py-2 text-xs shadow-lg">
      <p className="mb-1 font-medium text-foreground">{title}</p>
      <div className="flex flex-col gap-0.5 text-muted">{children}</div>
    </div>
  );
}
