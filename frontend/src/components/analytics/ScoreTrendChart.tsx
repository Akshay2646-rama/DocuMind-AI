import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { TooltipProps } from "recharts";
import type { RecentAttempt } from "@/types/api";
import { formatDate, prettyName } from "@/lib/format";
import { ChartTooltip } from "./ChartTooltip";
import { axisProps, chart } from "./chartTheme";

interface Point extends RecentAttempt {
  label: string; // "#1", "#2"... shown on the x axis
}

function TrendTooltip({ active, payload }: TooltipProps<number, string>) {
  if (!active || !payload?.length) return null;
  const p = payload[0].payload as Point;
  return (
    <ChartTooltip title={`${p.percentage}% · ${p.score} of ${p.total} correct`}>
      <span>{prettyName(p.filename)}</span>
      <span>{formatDate(p.date)}</span>
    </ChartTooltip>
  );
}

/** Line chart of the latest quiz scores (oldest on the left), with the overall average as a dashed line. */
export function ScoreTrendChart({ attempts, average }: { attempts: RecentAttempt[]; average: number }) {
  const data: Point[] = attempts.map((a, i) => ({ ...a, label: `#${i + 1}` }));

  return (
    <div className="h-64 w-full" role="img" aria-label={`Score trend for your last ${data.length} quizzes`}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 12, right: 16, bottom: 0, left: -12 }}>
          <CartesianGrid vertical={false} stroke={chart.grid} strokeDasharray="0" />
          <XAxis dataKey="label" {...axisProps} tickMargin={8} />
          <YAxis domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} tickFormatter={(v) => `${v}%`} {...axisProps} />
          <ReferenceLine
            y={average}
            stroke={chart.axis}
            strokeDasharray="4 4"
            label={{ value: `Avg ${average}%`, position: "insideTopRight", fill: chart.axis, fontSize: 11 }}
          />
          <Tooltip content={<TrendTooltip />} cursor={{ stroke: chart.grid, strokeWidth: 1 }} />
          <Line
            type="linear"
            dataKey="percentage"
            stroke={chart.accent}
            strokeWidth={2}
            dot={{ r: 4, fill: chart.accent, stroke: chart.surface, strokeWidth: 2 }}
            activeDot={{ r: 6, fill: chart.accent, stroke: chart.surface, strokeWidth: 2 }}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
