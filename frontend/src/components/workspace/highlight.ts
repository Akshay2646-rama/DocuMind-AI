import { normalize } from "@/lib/citations";

const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/**
 * Builds the function react-pdf calls for every piece of text on a page.
 * It returns HTML for that piece, so we can wrap matches in <mark>.
 *  - citeText: the source preview from the chat; text pieces that appear in it get a violet highlight
 *  - query: the search box text; each occurrence gets a yellow highlight
 */
export function makeTextRenderer(citeText: string | undefined, query: string) {
  const cite = citeText ? ` ${normalize(citeText)} ` : "";
  const q = query.trim().toLowerCase();

  return ({ str }: { str: string }) => {
    const safe = escapeHtml(str);
    const piece = normalize(str);
    // A piece of text (usually one line) that also appears in the cited passage
    if (cite && piece.length >= 4 && cite.includes(piece)) return `<mark class="cite-mark">${safe}</mark>`;
    if (q.length >= 2) {
      const lower = str.toLowerCase();
      if (!lower.includes(q)) return safe;
      let html = "";
      let i = 0;
      for (let at = lower.indexOf(q); at !== -1; at = lower.indexOf(q, i)) {
        html += escapeHtml(str.slice(i, at)) + `<mark class="search-mark">${escapeHtml(str.slice(at, at + q.length))}</mark>`;
        i = at + q.length;
      }
      return html + escapeHtml(str.slice(i));
    }
    return safe;
  };
}
