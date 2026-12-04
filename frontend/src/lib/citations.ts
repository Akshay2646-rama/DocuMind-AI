/**
 * The backend prompt asks the AI to cite pages like "(Page 12)".
 * Models also write "(Pages 12, 14)", "(Page 12 and 14)" or "(Pages 3-5)".
 * We turn each page number into a markdown link "#page-12" that the chat renders as a clickable chip.
 */
const CITATION = /\(\s*(?:Pages?|p\.)\s*([\d\s,–\-and&]+?)\s*\)/gi;

export function linkCitations(markdown: string): string {
  return markdown.replace(CITATION, (_match, list: string) => {
    const pages = expandPages(list);
    if (pages.length === 0) return _match;
    return " " + pages.map((p) => `[Page ${p}](#page-${p})`).join(" ");
  });
}

function expandPages(list: string): number[] {
  const pages: number[] = [];
  for (const part of list.split(/,|&|\band\b/)) {
    const range = part.trim().match(/^(\d+)\s*[–-]\s*(\d+)$/);
    if (range) {
      const [from, to] = [Number(range[1]), Number(range[2])];
      for (let p = from; p <= to && p - from < 10; p++) pages.push(p);
    } else if (/^\d+$/.test(part.trim())) {
      pages.push(Number(part.trim()));
    }
  }
  return [...new Set(pages)];
}

/** Words used to find a source passage inside the PDF text layer. */
export function normalize(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}
