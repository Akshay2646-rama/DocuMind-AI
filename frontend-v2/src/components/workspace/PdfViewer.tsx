import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Page } from "react-pdf";
import "react-pdf/dist/Page/TextLayer.css";
import { ChevronDown, ChevronUp, Minus, Plus, Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useWorkspaceStore } from "@/store/workspaceStore";
import { makeTextRenderer } from "./highlight";
import { cn } from "@/lib/utils";
import type { PDFDocumentProxy } from "@/lib/pdf";
import type { PageText } from "@/types/api";
 
const GAP = 16; // space between pages (px)
const PADDING = 16; // space above the first page
const ZOOMS = [0.5, 0.75, 1, 1.25, 1.5, 2];
const OVERSCAN = 2; // pages rendered above/below the visible ones
 
interface Props {
  pdf: PDFDocumentProxy;
  /** page texts from GET /documents/{id}, used for search */
  pageTexts?: PageText[];
}
 
/**
 * Continuous-scroll PDF viewer.
 * A 256-page book would be far too slow to draw all at once, so every page gets an
 * empty box of the right height, and only the pages near the screen are actually rendered.
 */
/** Index of the last page whose top is at or above y (binary search over sorted offsets). */
function pageIndexAt(offsets: number[], y: number): number {
  let lo = 0;
  let hi = offsets.length - 1;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    if (offsets[mid] <= y) lo = mid;
    else hi = mid - 1;
  }
  return lo;
}
 
export function PdfViewer({ pdf, pageTexts }: Props) {
  const numPages = pdf.numPages;
  const scrollRef = useRef<HTMLDivElement>(null);
  const [containerWidth, setContainerWidth] = useState(0);
  const [viewport, setViewport] = useState({ top: 0, height: 800 });
  // height / width of every page. Books often have a cover with a different shape than the other pages.
  const [aspects, setAspects] = useState<number[]>(() => Array(pdf.numPages).fill(1.414));
  const [zoomIndex, setZoomIndex] = useState(2); // 100%
  const [query, setQuery] = useState("");
  const [matchIndex, setMatchIndex] = useState(0);
  const [cite, setCite] = useState<{ page: number; text?: string } | null>(null);
  const [ringPage, setRingPage] = useState<number | null>(null);
 
  const currentPage = useWorkspaceStore((s) => s.currentPage);
  const setCurrentPage = useWorkspaceStore((s) => s.setCurrentPage);
  const target = useWorkspaceStore((s) => s.target);
 
  // Read every page's size once (only the page dictionary, nothing is drawn, so it is quick).
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const sizes: number[] = [];
      for (let start = 1; start <= numPages; start += 32) {
        const batch = Array.from({ length: Math.min(32, numPages - start + 1) }, (_, i) => pdf.getPage(start + i));
        for (const page of await Promise.all(batch)) {
          const v = page.getViewport({ scale: 1 });
          sizes.push(v.height / v.width);
        }
        if (start === 1 && !cancelled) setAspects(Array(numPages).fill(sizes[1] ?? sizes[0])); // quick first guess
      }
      if (!cancelled) setAspects(sizes);
    })();
    return () => {
      cancelled = true;
    };
  }, [pdf, numPages]);
 
  // Re-measure when the panel is resized.
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => setContainerWidth(entry.contentRect.width));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
 
  const zoom = ZOOMS[zoomIndex];
  const fitWidth = Math.min(Math.max(containerWidth - 48, 240), 900);
  const pageWidth = Math.round(fitWidth * zoom);
  // Each page's height and its top position (a running total), recalculated on zoom or resize.
  const { heights, offsets, totalHeight } = useMemo(() => {
    const heights = aspects.map((a) => Math.round(pageWidth * a));
    const offsets: number[] = [];
    let y = PADDING;
    for (const h of heights) {
      offsets.push(y);
      y += h + GAP;
    }
    return { heights, offsets, totalHeight: y };
  }, [aspects, pageWidth]);
 
  const scrollToPage = useCallback(
    (page: number, behavior: ScrollBehavior = "smooth") => {
      const el = scrollRef.current;
      if (!el) return;
      const top = offsets[page - 1] - PADDING;
      // Smooth only for short hops; a long smooth scroll is slow and easy to interrupt.
      const far = Math.abs(el.scrollTop - top) > el.clientHeight * 3;
      el.scrollTo({ top, behavior: far ? "auto" : behavior });
    },
    [offsets],
  );
 
  // Which page is on screen? The one at about a third of the way down the viewer.
  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    setViewport({ top: el.scrollTop, height: el.clientHeight });
    const page = pageIndexAt(offsets, el.scrollTop + el.clientHeight * 0.35) + 1;
    if (page !== useWorkspaceStore.getState().currentPage) setCurrentPage(page);
  };
 
  // After zooming (or when page sizes finish loading), stay on the same page.
  useLayoutEffect(() => {
    scrollToPage(useWorkspaceStore.getState().currentPage, "auto");
  }, [scrollToPage]);
 
  // A citation or thumbnail was clicked: scroll there, ring the page, highlight the passage.
  useEffect(() => {
    if (!target) return;
    scrollToPage(target.page);
    setCite({ page: target.page, text: target.text });
    setRingPage(target.page);
    const timer = setTimeout(() => setRingPage(null), 2200);
    return () => clearTimeout(timer);
  }, [target, scrollToPage]);
 
  // Search: which pages contain the query (from the extracted text the backend stored).
  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (q.length < 2 || !pageTexts) return [];
    return pageTexts.filter((p) => p.text.toLowerCase().includes(q)).map((p) => p.page);
  }, [query, pageTexts]);
 
  const goToMatch = (index: number) => {
    if (matches.length === 0) return;
    const i = (index + matches.length) % matches.length;
    setMatchIndex(i);
    scrollToPage(matches[i]);
  };
 
  // Only these pages are rendered.
  const first = Math.max(1, pageIndexAt(offsets, viewport.top) + 1 - OVERSCAN);
  const last = Math.min(numPages, pageIndexAt(offsets, viewport.top + viewport.height) + 1 + OVERSCAN);
 
  return (
    <div className="flex h-full flex-col bg-background">
      {/* Toolbar */}
      <div className="flex h-12 shrink-0 items-center gap-2 border-b border-border px-3">
        <form
          className="flex items-center gap-1 text-xs text-muted"
          onSubmit={(e) => {
            e.preventDefault();
            const value = Number(new FormData(e.currentTarget).get("page"));
            if (value >= 1 && value <= numPages) scrollToPage(value);
          }}
        >
          <Input
            key={currentPage}
            name="page"
            defaultValue={currentPage}
            className="h-7 w-12 px-1 text-center text-xs tabular-nums"
            aria-label="Page number"
          />
          <span className="tabular-nums">/ {numPages}</span>
        </form>
 
        <div className="mx-1 h-5 w-px bg-border" />
        <Button variant="ghost" size="icon" className="size-7" onClick={() => setZoomIndex((z) => Math.max(0, z - 1))} disabled={zoomIndex === 0} aria-label="Zoom out">
          <Minus />
        </Button>
        <button
          className="w-12 text-center text-xs tabular-nums text-muted hover:text-foreground"
          onClick={() => setZoomIndex(2)}
          title="Reset zoom"
        >
          {Math.round(zoom * 100)}%
        </button>
        <Button variant="ghost" size="icon" className="size-7" onClick={() => setZoomIndex((z) => Math.min(ZOOMS.length - 1, z + 1))} disabled={zoomIndex === ZOOMS.length - 1} aria-label="Zoom in">
          <Plus />
        </Button>
 
        <div className="relative ml-auto flex items-center">
          <Search className="pointer-events-none absolute left-2 size-3.5 text-muted" />
          <Input
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setMatchIndex(0);
            }}
            onKeyDown={(e) => e.key === "Enter" && goToMatch(e.shiftKey ? matchIndex - 1 : matchIndex + (matches.length ? 1 : 0))}
            placeholder="Search in PDF"
            className="h-7 w-36 pl-7 pr-7 text-xs sm:w-44"
            aria-label="Search in PDF"
          />
          {query && (
            <button className="absolute right-2 text-muted hover:text-foreground" onClick={() => setQuery("")} aria-label="Clear search">
              <X className="size-3.5" />
            </button>
          )}
        </div>
        {query.trim().length >= 2 && (
          <div className="flex items-center gap-0.5 text-xs text-muted">
            <span className="w-16 text-center tabular-nums" aria-live="polite">
              {matches.length ? `${matchIndex + 1} of ${matches.length}` : "No pages"}
            </span>
            <Button variant="ghost" size="icon" className="size-7" onClick={() => goToMatch(matchIndex - 1)} disabled={!matches.length} aria-label="Previous match">
              <ChevronUp />
            </Button>
            <Button variant="ghost" size="icon" className="size-7" onClick={() => goToMatch(matchIndex + 1)} disabled={!matches.length} aria-label="Next match">
              <ChevronDown />
            </Button>
          </div>
        )}
      </div>
 
      {/* Pages */}
      <div ref={scrollRef} onScroll={handleScroll} className="relative flex-1 overflow-auto bg-surface-2/40" data-testid="pdf-scroll">
        <div style={{ height: totalHeight }} className="relative">
          {Array.from({ length: last - first + 1 }, (_, i) => first + i).map((pageNumber) => (
            <PageBox
              key={pageNumber}
              pdf={pdf}
              pageNumber={pageNumber}
              width={pageWidth}
              height={heights[pageNumber - 1]}
              top={offsets[pageNumber - 1]}
              ring={ringPage === pageNumber}
              citeText={cite?.page === pageNumber ? cite.text : undefined}
              query={query}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
 
interface PageBoxProps {
  pdf: PDFDocumentProxy;
  pageNumber: number;
  width: number;
  height: number;
  top: number;
  ring: boolean;
  citeText?: string;
  query: string;
}
 
function PageBox({ pdf, pageNumber, width, height, top, ring, citeText, query }: PageBoxProps) {
  // New function only when the highlight changes, so the text layer isn't rebuilt on every scroll.
  const textRenderer = useMemo(() => makeTextRenderer(citeText, query), [citeText, query]);
 
  return (
    <div
      data-page={pageNumber}
      style={{ top, width, height, left: `max(0px, calc(50% - ${width / 2}px))` }}
      className={cn(
        "absolute overflow-hidden rounded-sm bg-white shadow-lg shadow-black/20 transition-shadow duration-500",
        ring && "ring-4 ring-accent ring-offset-2 ring-offset-background",
      )}
    >
      <Page
        pdf={pdf}
        pageNumber={pageNumber}
        width={width}
        renderAnnotationLayer={false}
        customTextRenderer={textRenderer}
        loading={<Skeleton className="h-full w-full rounded-none bg-neutral-200" />}
        error={<p className="p-4 text-sm text-neutral-500">Could not render page {pageNumber}.</p>}
      />
      <span className="pointer-events-none absolute bottom-2 right-2 rounded bg-black/50 px-1.5 py-0.5 text-[10px] text-white">
        {pageNumber}
      </span>
    </div>
  );
}
 