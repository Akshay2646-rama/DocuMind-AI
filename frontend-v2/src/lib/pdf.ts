import { pdfjs } from "react-pdf";
import type { PDFDocumentProxy } from "pdfjs-dist";

// PDF.js parses PDFs in a Web Worker (a background thread) so the page never freezes.
// Vite turns this URL into a file it serves with the app.
pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();

export { pdfjs };
export type { PDFDocumentProxy };

/** Loads a PDF Blob once; every Page and Thumbnail then reuses the same parsed document. */
export async function loadPdf(blob: Blob): Promise<PDFDocumentProxy> {
  const data = new Uint8Array(await blob.arrayBuffer());
  return pdfjs.getDocument({ data }).promise;
}

export interface OutlineEntry {
  title: string;
  page: number | null;
  children: OutlineEntry[];
}

/** Reads the PDF's table of contents (bookmarks) and works out each entry's page number. */
export async function loadOutline(pdf: PDFDocumentProxy): Promise<OutlineEntry[]> {
  const outline = await pdf.getOutline();
  if (!outline) return [];

  type RawItem = (typeof outline)[number];
  const resolve = async (item: RawItem): Promise<OutlineEntry> => {
    let page: number | null = null;
    try {
      const dest = typeof item.dest === "string" ? await pdf.getDestination(item.dest) : item.dest;
      if (dest && dest[0]) page = (await pdf.getPageIndex(dest[0])) + 1;
    } catch {
      page = null;
    }
    return { title: item.title, page, children: await Promise.all((item.items ?? []).map(resolve)) };
  };
  return Promise.all(outline.map(resolve));
}
