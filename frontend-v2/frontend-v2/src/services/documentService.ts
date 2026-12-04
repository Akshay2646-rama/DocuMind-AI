import { http } from "./http";
import type {
  DeleteResponse,
  DocumentDetail,
  DocumentsResponse,
  UploadResponse,
} from "@/types/api";

export const documentService = {
  async list(): Promise<DocumentsResponse> {
    const { data } = await http.get<DocumentsResponse>("/documents");
    return data;
  },

  async get(documentId: string): Promise<DocumentDetail> {
    const { data } = await http.get<DocumentDetail>(`/documents/${documentId}`);
    return data;
  },

  /**
   * Sends the PDF as multipart form data (field name "file", like the backend expects).
   * onProgress gets 0-100 while the bytes are being uploaded.
   */
  async upload(file: File, onProgress?: (percent: number) => void): Promise<UploadResponse> {
    const form = new FormData();
    form.append("file", file);
    const { data } = await http.post<UploadResponse>("/documents/upload", form, {
      // Embedding a big PDF can take a while on a laptop.
      timeout: 5 * 60_000,
      onUploadProgress: (event) => {
        if (onProgress && event.total) onProgress(Math.round((event.loaded * 100) / event.total));
      },
    });
    return data;
  },

  async remove(documentId: string): Promise<DeleteResponse> {
    const { data } = await http.delete<DeleteResponse>(`/documents/${documentId}`);
    return data;
  },

  /** The original PDF as a Blob (used by the PDF viewer in Phase F3). */
  async file(documentId: string): Promise<Blob> {
    const { data } = await http.get<Blob>(`/documents/${documentId}/file`, { responseType: "blob" });
    return data;
  },
};
