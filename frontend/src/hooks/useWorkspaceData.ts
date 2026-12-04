import { useQuery } from "@tanstack/react-query";
import { documentService } from "@/services/documentService";
import { loadOutline, loadPdf } from "@/lib/pdf";

/** Downloads the original PDF (GET /documents/{id}/file) and parses it with PDF.js. */
export function usePdf(documentId: string) {
  return useQuery({
    queryKey: ["documents", documentId, "pdf"],
    queryFn: async () => loadPdf(await documentService.file(documentId)),
    staleTime: Infinity,
    gcTime: 5 * 60_000,
  });
}

/** Page texts (GET /documents/{id}), used for search inside the PDF. */
export function useDocumentText(documentId: string) {
  return useQuery({
    queryKey: ["documents", documentId],
    queryFn: () => documentService.get(documentId),
    staleTime: Infinity,
  });
}

export function useOutline(documentId: string, pdf: Awaited<ReturnType<typeof loadPdf>> | undefined) {
  return useQuery({
    queryKey: ["documents", documentId, "outline"],
    queryFn: () => loadOutline(pdf!),
    enabled: Boolean(pdf),
    staleTime: Infinity,
  });
}
