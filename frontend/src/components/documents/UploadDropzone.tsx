import { useRef, useState, type DragEvent } from "react";
import { UploadCloud } from "lucide-react";
import { cn } from "@/lib/utils";

/** Drag-and-drop area that also opens the file picker on click or Enter. */
export function UploadDropzone({ onFiles, compact = false }: { onFiles: (files: File[]) => void; compact?: boolean }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  function handleDrop(event: DragEvent) {
    event.preventDefault();
    setDragging(false);
    const files = Array.from(event.dataTransfer.files);
    if (files.length) onFiles(files);
  }

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => inputRef.current?.click()}
      onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && inputRef.current?.click()}
      onDragOver={(e) => {
        e.preventDefault(); // required, or the browser opens the PDF instead
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
      className={cn(
        "group flex cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-border bg-surface/50 text-center transition-colors",
        "hover:border-accent/50 hover:bg-accent/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
        compact ? "gap-2 px-4 py-6" : "gap-3 px-6 py-12",
        dragging && "border-accent bg-accent/10",
      )}
    >
      <div className={cn("flex items-center justify-center rounded-full bg-accent/10 text-accent transition-transform group-hover:scale-105", compact ? "size-10" : "size-12")}>
        <UploadCloud className="size-5" />
      </div>
      <div>
        <p className="font-medium">
          {dragging ? "Drop to upload" : "Drag & drop PDFs here, or "}
          {!dragging && <span className="text-accent">browse</span>}
        </p>
        <p className="mt-1 text-xs text-muted">PDF with selectable text · up to 10 MB each</p>
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="application/pdf,.pdf"
        multiple
        className="hidden"
        onChange={(e) => {
          const files = Array.from(e.target.files ?? []);
          if (files.length) onFiles(files);
          e.target.value = ""; // allow picking the same file again
        }}
      />
    </div>
  );
}
