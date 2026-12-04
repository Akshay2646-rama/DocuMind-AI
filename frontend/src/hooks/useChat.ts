import { useCallback, useRef, useState } from "react";
import { chatService } from "@/services/chatService";
import { useChatStore, type ChatMessage } from "@/store/chatStore";
import type { ApiError } from "@/lib/errors";

const EMPTY: ChatMessage[] = [];

export function useChat(documentId: string) {
  const messages = useChatStore((s) => s.chats[documentId] ?? EMPTY);
  const { add, patch, appendText, removeFrom, clear } = useChatStore.getState();
  const [streaming, setStreaming] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const send = useCallback(
    async (question: string) => {
      const text = question.trim();
      if (!text || streaming) return;

      add(documentId, { id: crypto.randomUUID(), role: "user", content: text });
      const answerId = crypto.randomUUID();
      add(documentId, { id: answerId, role: "assistant", content: "", status: "streaming" });

      const controller = new AbortController();
      abortRef.current = controller;
      setStreaming(true);
      try {
        await chatService.stream(documentId, text, {
          signal: controller.signal,
          onSources: (sources) => patch(documentId, answerId, { sources }),
          onToken: (piece) => appendText(documentId, answerId, piece),
        });
        patch(documentId, answerId, { status: "done" });
      } catch (error) {
        if ((error as Error).name === "AbortError") {
          patch(documentId, answerId, { status: "stopped" });
        } else {
          patch(documentId, answerId, { status: "error", error: (error as ApiError).message });
        }
      } finally {
        abortRef.current = null;
        setStreaming(false);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [documentId, streaming],
  );

  /** Ask the last question again: remove it and its answer, then send it fresh. */
  const regenerate = useCallback(() => {
    const lastUser = [...messages].reverse().find((m) => m.role === "user");
    if (!lastUser || streaming) return;
    removeFrom(documentId, lastUser.id);
    void send(lastUser.content);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [messages, streaming, send, documentId]);

  const stop = () => abortRef.current?.abort();

  return { messages, streaming, send, regenerate, stop, clear: () => clear(documentId) };
}
