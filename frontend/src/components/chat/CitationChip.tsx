import { FileText } from "lucide-react";
import { cn } from "@/lib/utils";

export function CitationChip({ page, onClick, className }: { page: number; onClick: () => void; className?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "mx-0.5 inline-flex items-center gap-1 rounded-full border border-accent/30 bg-accent/10 px-2 py-px align-baseline text-[11px] font-medium text-accent transition-colors hover:bg-accent/20",
        className,
      )}
      title={`Show page ${page}`}
    >
      <FileText className="size-3" />
      Page {page}
    </button>
  );
}
