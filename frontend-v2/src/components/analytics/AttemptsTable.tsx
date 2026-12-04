import type { RecentAttempt } from "@/types/api";
import { formatDate, prettyName } from "@/lib/format";

/** The same data as the trend chart, as a table (easier to read exact numbers, and screen-reader friendly). */
export function AttemptsTable({ attempts }: { attempts: RecentAttempt[] }) {
  const rows = [...attempts].reverse(); // newest first in the table
  return (
    <div className="-mx-6 max-h-64 overflow-auto">
      <table className="w-full min-w-[420px] text-left">
        <thead className="sticky top-0 bg-surface">
          <tr className="border-b border-border text-xs uppercase tracking-wide text-muted">
            <th className="px-6 py-2 font-medium">Date</th>
            <th className="px-3 py-2 font-medium">Document</th>
            <th className="px-6 py-2 text-right font-medium">Score</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((a) => (
            <tr key={a.date} className="border-b border-border last:border-0">
              <td className="whitespace-nowrap px-6 py-2.5 text-muted">{formatDate(a.date)}</td>
              <td className="max-w-[200px] truncate px-3 py-2.5">{prettyName(a.filename)}</td>
              <td className="px-6 py-2.5 text-right tabular-nums">
                {a.percentage}% <span className="text-muted">({a.score}/{a.total})</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
