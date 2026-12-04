import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, FileText, Loader2, X, XCircle } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { formatBytes } from "@/lib/format";
import type { UploadItem } from "@/hooks/useUploadQueue";

const STATUS_TEXT = {
  uploading: (i: UploadItem) => `Uploading… ${i.progress}%`,
  processing: () => "Processing: extracting text and creating embeddings…",
  ready: (i: UploadItem) => `Ready · ${i.pageCount} pages`,
  failed: (i: UploadItem) => i.error ?? "Failed",
};

export function UploadList({ items, onDismiss, onClear }: { items: UploadItem[]; onDismiss: (id: string) => void; onClear: () => void }) {
  if (items.length === 0) return null;
  const hasFinished = items.some((i) => i.status === "ready" || i.status === "failed");

  return (
    <div className="mt-4 rounded-lg border border-border bg-surface">
      <div className="flex items-center justify-between border-b border-border px-4 py-2.5">
        <span className="text-xs font-medium uppercase tracking-wide text-muted">Uploads</span>
        {hasFinished && (
          <Button variant="ghost" size="sm" onClick={onClear}>
            Clear finished
          </Button>
        )}
      </div>
      <ul className="divide-y divide-border">
        <AnimatePresence initial={false}>
          {items.map((item) => (
            <motion.li
              key={item.id}
              layout
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="flex items-center gap-3 px-4 py-3"
            >
              <StatusIcon status={item.status} />
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2">
                  <p className="truncate font-medium">{item.name}</p>
                  <span className="shrink-0 text-xs text-muted">{formatBytes(item.size)}</span>
                </div>
                <p className={item.status === "failed" ? "text-xs text-danger" : "text-xs text-muted"}>
                  {STATUS_TEXT[item.status](item)}
                </p>
                {(item.status === "uploading" || item.status === "processing") && (
                  <Progress value={item.progress} indeterminate={item.status === "processing"} className="mt-2" />
                )}
              </div>
              {item.status === "ready" && item.documentId && (
                <Button asChild size="sm" variant="secondary">
                  <Link to={`/app/workspace/${item.documentId}`}>Open</Link>
                </Button>
              )}
              {(item.status === "ready" || item.status === "failed") && (
                <button onClick={() => onDismiss(item.id)} className="text-muted hover:text-foreground" aria-label="Dismiss">
                  <X className="size-4" />
                </button>
              )}
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
    </div>
  );
}

function StatusIcon({ status }: { status: UploadItem["status"] }) {
  if (status === "ready") return <CheckCircle2 className="size-5 shrink-0 text-success" />;
  if (status === "failed") return <XCircle className="size-5 shrink-0 text-danger" />;
  if (status === "processing") return <Loader2 className="size-5 shrink-0 animate-spin text-accent" />;
  return <FileText className="size-5 shrink-0 text-muted" />;
}
