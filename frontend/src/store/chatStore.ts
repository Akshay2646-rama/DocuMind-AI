import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { Source } from "@/types/api";

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  sources?: Source[];
  status?: "streaming" | "done" | "error" | "stopped";
  error?: string;
}

interface ChatState {
  /** documentId -> messages. The backend does not store chats, so we keep them per browser tab. */
  chats: Record<string, ChatMessage[]>;
  add: (documentId: string, message: ChatMessage) => void;
  patch: (documentId: string, id: string, patch: Partial<ChatMessage>) => void;
  appendText: (documentId: string, id: string, text: string) => void;
  removeFrom: (documentId: string, id: string) => void;
  clear: (documentId: string) => void;
}

const mapMessages = (list: ChatMessage[] | undefined, id: string, fn: (m: ChatMessage) => ChatMessage) =>
  (list ?? []).map((m) => (m.id === id ? fn(m) : m));

export const useChatStore = create<ChatState>()(
  persist(
    (set) => ({
      chats: {},
      add: (docId, message) => set((s) => ({ chats: { ...s.chats, [docId]: [...(s.chats[docId] ?? []), message] } })),
      patch: (docId, id, patch) =>
        set((s) => ({ chats: { ...s.chats, [docId]: mapMessages(s.chats[docId], id, (m) => ({ ...m, ...patch })) } })),
      appendText: (docId, id, text) =>
        set((s) => ({
          chats: { ...s.chats, [docId]: mapMessages(s.chats[docId], id, (m) => ({ ...m, content: m.content + text })) },
        })),
      /** Removes a message and everything after it (used by Regenerate). */
      removeFrom: (docId, id) =>
        set((s) => {
          const list = s.chats[docId] ?? [];
          const index = list.findIndex((m) => m.id === id);
          return { chats: { ...s.chats, [docId]: index < 0 ? list : list.slice(0, index) } };
        }),
      clear: (docId) => set((s) => ({ chats: { ...s.chats, [docId]: [] } })),
    }),
    // sessionStorage: survives a refresh, cleared when the tab closes. Nothing secret is stored.
    { name: "documind-chats", storage: createJSONStorage(() => sessionStorage) },
  ),
);
