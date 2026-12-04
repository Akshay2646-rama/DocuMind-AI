import { API_URL } from "./http";
import { ApiError } from "@/lib/errors";
import { useAuthStore } from "@/store/authStore";
import type { Source, StreamEvent } from "@/types/api";

interface StreamHandlers {
  onSources: (sources: Source[]) => void;
  onToken: (text: string) => void;
  signal?: AbortSignal;
}

/**
 * Calls POST /chat/{id}/stream and reads the NDJSON answer piece by piece.
 * We use fetch here, not Axios, because in the browser Axios can't read a response body while it is still arriving.
 */
async function stream(documentId: string, question: string, handlers: StreamHandlers): Promise<void> {
  const token = useAuthStore.getState().token;

  let response: Response;
  try {
    response = await fetch(`${API_URL}/chat/${documentId}/stream`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ question }),
      signal: handlers.signal,
    });
  } catch (error) {
    if ((error as Error).name === "AbortError") throw error;
    throw new ApiError("Cannot reach the server. Is the backend running?", null);
  }

  // Errors before streaming starts (401, 404, 422...) come back as normal JSON.
  if (!response.ok || !response.body) {
    if (response.status === 401) useAuthStore.getState().logout();
    const body = await response.json().catch(() => ({}));
    const detail = typeof body.detail === "string" ? body.detail : `Request failed (${response.status})`;
    throw new ApiError(detail, response.status);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  const handleLine = (line: string) => {
    if (!line.trim()) return;
    const event = JSON.parse(line) as StreamEvent;
    if (event.type === "sources") handlers.onSources(event.sources);
    else if (event.type === "token") handlers.onToken(event.text);
    else if (event.type === "error") throw new ApiError(event.message, 503);
  };

  // A network chunk can end in the middle of a line, so keep the unfinished part in "buffer".
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";
    lines.forEach(handleLine);
  }
  handleLine(buffer);
}

export const chatService = { stream };
