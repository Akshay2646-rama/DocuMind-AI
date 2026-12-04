import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import type { WeakPage } from "@/types/api";
import { prettyName } from "@/lib/format";

/** The pages you get wrong most often, with a link that opens the workspace on that page. */
export function WeakPagesTable({ pages }: { pages: WeakPage[] }) {
  return (
    <div className="-mx-6 overflow-x-auto">
      <table className="w-full min-w-[520px] text-left">
        <thead>
          <tr className="border-b border-border text-xs uppercase tracking-wide text-muted">
            <th className="px-6 py-2 font-medium">Document</th>
            <th className="px-3 py-2 font-medium">Page</th>
            <th className="px-3 py-2 font-medium">Missed</th>
            <th className="px-3 py-2 font-medium">Miss rate</th>
            <th className="px-6 py-2" />
          </tr>
        </thead>
        <tbody>
          {pages.map((w) => {
            const rate = w.asked ? Math.round((w.wrong / w.asked) * 100) : 0;
            return (
              <tr key={`${w.document_id}-${w.page}`} className="border-b border-border last:border-0">
                <td className="max-w-[220px] truncate px-6 py-3 font-medium">{prettyName(w.filename)}</td>
                <td className="px-3 py-3 tabular-nums">{w.page ?? "–"}</td>
                <td className="px-3 py-3 tabular-nums text-muted">
                  {w.wrong} of {w.asked}
                </td>
                <td className="px-3 py-3">
                  <div className="flex items-center gap-2">
                    <div className="h-1.5 w-20 overflow-hidden rounded-full bg-surface-2">
                      <div className="h-full rounded-full bg-accent" style={{ width: `${rate}%` }} />
                    </div>
                    <span className="tabular-nums text-muted">{rate}%</span>
                  </div>
                </td>
                <td className="px-6 py-3 text-right">
                  {w.page !== null && (
                    <Link
                      to={`/app/workspace/${w.document_id}?page=${w.page}`}
                      className="inline-flex items-center gap-1 whitespace-nowrap text-accent hover:underline"
                    >
                      Review <ArrowRight className="size-3.5" />
                    </Link>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
