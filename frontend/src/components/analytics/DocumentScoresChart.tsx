import { Bar, BarChart, CartesianGrid, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { TooltipProps } from "recharts";
import type { DocumentPerformance } from "@/types/api";
import { prettyName } from "@/lib/format";
import { ChartTooltip } from "./ChartTooltip";
import { axisProps, chart } from "./chartTheme";

function DocTooltip({ active, payload }: TooltipProps<number, string>) {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload as DocumentPerformance;
  return (
    <ChartTooltip title={prettyName(d.filename)}>
      <span>Average score: {d.average_score}%</span>
      <span>
        {d.quizzes_taken} {d.quizzes_taken === 1 ? "quiz" : "quizzes"} taken
      </span>
    </ChartTooltip>
  );
}

/** Shorten long file names so the y axis stays readable. */
function shortName(filename: string) {
  const name = prettyName(filename);
  return name.length > 18 ? `${name.slice(0, 17)}…` : name;
}

/** Horizontal bars: average score for each document you have been quizzed on. */
export function DocumentScoresChart({ documents }: { documents: DocumentPerformance[] }) {
  // Each bar gets 44px, so the chart grows with the number of documents.
  const height = Math.max(120, documents.length * 44 + 32);

  return (
    <div style={{ height }} className="w-full" role="img" aria-label="Average score per document">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={documents} layout="vertical" margin={{ top: 0, right: 40, bottom: 0, left: 0 }}>
          <CartesianGrid horizontal={false} stroke={chart.grid} />
          <XAxis type="number" domain={[0, 100]} ticks={[0, 50, 100]} tickFormatter={(v) => `${v}%`} {...axisProps} />
          <YAxis type="category" dataKey="filename" width={130} tickFormatter={shortName} {...axisProps} />
          <Tooltip content={<DocTooltip />} cursor={{ fill: chart.cursor }} />
          <Bar dataKey="average_score" fill={chart.accent} barSize={16} radius={[0, 4, 4, 0]} isAnimationActive={false}>
            <LabelList dataKey="average_score" position="right" formatter={(v: number) => `${v}%`} fill={chart.axis} fontSize={12} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
