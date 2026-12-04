import { useCallback, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { documentService } from "@/services/documentService";
import { documentKeys } from "./useDocuments";
import type { ApiError } from "@/lib/errors";

export const MAX_FILE_SIZE = 10 * 1024 * 1024; // same 10 MB limit as the backend

/**
 * uploading  = bytes are still being sent (progress 0-99)
 * processing = all bytes sent, server is extracting text + creating embeddings
 * ready / failed = the server answered
 */
export type UploadStatus = "uploading" | "processing" | "ready" | "failed";

export interface UploadItem {
  id: string;
  name: string;
  size: number;
  progress: number;
  status: UploadStatus;
  error?: string;
  documentId?: string;
  pageCount?: number;
}

/** Checks the same rules as the backend before wasting an upload. */
export function checkFile(file: File): string | null {
  if (!file.name.toLowerCase().endsWith(".pdf")) return "Only PDF files are allowed.";
  if (file.size > MAX_FILE_SIZE) return "File is larger than 10 MB.";
  if (file.size === 0) return "File is empty.";
  return null;
}

export function useUploadQueue() {
  const queryClient = useQueryClient();
  const [items, setItems] = useState<UploadItem[]>([]);

  const update = (id: string, patch: Partial<UploadItem>) =>
    setItems((prev) => prev.map((item) => (item.id === id ? { ...item, ...patch } : item)));

  const uploadFiles = useCallback(
    async (files: File[]) => {
      const queued = files.map((file) => ({
        file,
        item: {
          id: crypto.randomUUID(),
          name: file.name,
          size: file.size,
          progress: 0,
          status: "uploading" as UploadStatus,
        },
      }));
      setItems((prev) => [...queued.map((q) => q.item), ...prev]);

      // One at a time: the backend embeds each PDF on the CPU, so parallel uploads would only slow it down.
      for (const { file, item } of queued) {
        const problem = checkFile(file);
        if (problem) {
          update(item.id, { status: "failed", error: problem });
          continue;
        }
        try {
          const result = await documentService.upload(file, (percent) =>
            update(item.id, percent >= 100 ? { progress: 100, status: "processing" } : { progress: percent }),
          );
          update(item.id, {
            status: "ready",
            progress: 100,
            documentId: result.document_id,
            pageCount: result.page_count,
          });
          toast.success("Document ready", { description: `${result.filename} · ${result.page_count} pages` });
          queryClient.invalidateQueries({ queryKey: documentKeys.all });
        } catch (error) {
          const message = (error as ApiError).message;
          update(item.id, { status: "failed", error: message });
          toast.error(`Upload failed: ${file.name}`, { description: message });
        }
      }
    },
    [queryClient],
  );

  const dismiss = (id: string) => setItems((prev) => prev.filter((item) => item.id !== id));
  const clearFinished = () => setItems((prev) => prev.filter((i) => i.status === "uploading" || i.status === "processing"));

  return { items, uploadFiles, dismiss, clearFinished };
}
