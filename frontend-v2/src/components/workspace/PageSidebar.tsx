import { useEffect, useRef, useState } from "react";
import { Page } from "react-pdf";
import * as Tabs from "@radix-ui/react-tabs";
import { ListTree } from "lucide-react";
import { useWorkspaceStore } from "@/store/workspaceStore";
import { useOutline } from "@/hooks/useWorkspaceData";
import { cn } from "@/lib/utils";
import type { OutlineEntry, PDFDocumentProxy } from "@/lib/pdf";
 
const THUMB_WIDTH = 120;
 
/** Left panel: page thumbnails, and the PDF's table of contents if it has one. */
export function PageSidebar({ documentId, pdf }: { documentId: string; pdf: PDFDocumentProxy }) {
  const outline = useOutline(documentId, pdf);
 
  return (
    <Tabs.Root defaultValue="pages" className="flex h-full flex-col bg-surface">
      <Tabs.List className="flex h-12 shrink-0 items-center gap-1 border-b border-border px-2">
        {["pages", "outline"].map((tab) => (
          <Tabs.Trigger
            key={tab}
            value={tab}
            className="rounded-md px-3 py-1.5 text-xs font-medium capitalize text-muted data-[state=active]:bg-surface-2 data-[state=active]:text-foreground"
          >
            {tab}
          </Tabs.Trigger>
        ))}
      </Tabs.List>
      <Tabs.Content value="pages" className="min-h-0 flex-1">
        <Thumbnails pdf={pdf} />
      </Tabs.Content>
      <Tabs.Content value="outline" className="min-h-0 flex-1 overflow-auto p-2">
        {outline.data && outline.data.length > 0 ? (
          <OutlineTree items={outline.data} />
        ) : (
          <div className="flex flex-col items-center gap-2 px-4 py-10 text-center text-xs text-muted">
            <ListTree className="size-5" />
            {outline.isPending ? "Reading outline…" : "This PDF has no table of contents."}
          </div>
        )}
      </Tabs.Content>
    </Tabs.Root>
  );
}
 
function Thumbnails({ pdf }: { pdf: PDFDocumentProxy }) {
  const currentPage = useWorkspaceStore((s) => s.currentPage);
  const jumpTo = useWorkspaceStore((s) => s.jumpTo);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState<Set<number>>(new Set([1, 2, 3, 4, 5, 6]));
 
  // Draw a thumbnail only when its box scrolls into view.
  useEffect(() => {
    const root = scrollRef.current;
    if (!root) return;
    const observer = new IntersectionObserver(
      (entries) => {
        setVisible((prev) => {
          const next = new Set(prev);
          entries.forEach((e) => e.isIntersecting && next.add(Number((e.target as HTMLElement).dataset.thumb)));
          return next;
        });
      },
      { root, rootMargin: "400px 0px" },
    );
    root.querySelectorAll("[data-thumb]").forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [pdf]);
 
  // Keep the current page's thumbnail in view while reading.
  // We move only this list's scrollTop. scrollIntoView() would also interrupt the PDF viewer's
  // smooth scroll in Chrome, which made citation jumps stop on the wrong page.
  useEffect(() => {
    const root = scrollRef.current;
    const item = root?.querySelector<HTMLElement>(`[data-thumb="${currentPage}"]`);
    if (!root || !item) return;
    const top = item.offsetTop - root.offsetTop;
    if (top < root.scrollTop) root.scrollTop = top - 8;
    else if (top + item.offsetHeight > root.scrollTop + root.clientHeight) {
      root.scrollTop = top + item.offsetHeight - root.clientHeight + 8;
    }
  }, [currentPage]);
 
  return (
    <div ref={scrollRef} className="h-full overflow-auto px-3 py-3">
      <ul className="flex flex-col items-center gap-3">
        {Array.from({ length: pdf.numPages }, (_, i) => i + 1).map((n) => (
          <li key={n} data-thumb={n}>
            <button onClick={() => jumpTo(n)} className="group flex flex-col items-center gap-1" aria-label={`Go to page ${n}`}>
              <div
                className={cn(
                  "overflow-hidden rounded-sm bg-white ring-1 ring-border transition",
                  n === currentPage ? "ring-2 ring-accent" : "group-hover:ring-muted",
                )}
                style={{ width: THUMB_WIDTH, minHeight: THUMB_WIDTH * 1.3 }}
              >
                {visible.has(n) && (
                  <Page pdf={pdf} pageNumber={n} width={THUMB_WIDTH} renderTextLayer={false} renderAnnotationLayer={false} loading="" />
                )}
              </div>
              <span className={cn("text-[11px] tabular-nums", n === currentPage ? "text-accent" : "text-muted")}>{n}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
 
function OutlineTree({ items, depth = 0 }: { items: OutlineEntry[]; depth?: number }) {
  const jumpTo = useWorkspaceStore((s) => s.jumpTo);
  return (
    <ul>
      {items.map((item, i) => (
        <li key={`${item.title}-${i}`}>
          <button
            disabled={!item.page}
            onClick={() => item.page && jumpTo(item.page)}
            className="flex w-full items-baseline gap-2 rounded-md px-2 py-1.5 text-left text-xs hover:bg-surface-2 disabled:opacity-50"
            style={{ paddingLeft: 8 + depth * 12 }}
          >
            <span className="flex-1 truncate">{item.title}</span>
            {item.page && <span className="tabular-nums text-muted">{item.page}</span>}
          </button>
          {item.children.length > 0 && <OutlineTree items={item.children} depth={depth + 1} />}
        </li>
      ))}
    </ul>
  );
}
 