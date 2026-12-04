import { create } from "zustand";

export interface JumpTarget {
  page: number;
  /** text to highlight on that page (a source preview), if any */
  text?: string;
  /** changes on every click, so clicking the same citation twice still scrolls */
  nonce: number;
}

interface WorkspaceState {
  currentPage: number;
  target: JumpTarget | null;
  setCurrentPage: (page: number) => void;
  jumpTo: (page: number, text?: string) => void;
  reset: () => void;
}

/** Shared by the thumbnails, the PDF viewer and the chat (citations call jumpTo). */
export const useWorkspaceStore = create<WorkspaceState>()((set) => ({
  currentPage: 1,
  target: null,
  setCurrentPage: (page) => set({ currentPage: page }),
  jumpTo: (page, text) => set({ target: { page, text, nonce: Date.now() } }),
  reset: () => set({ currentPage: 1, target: null }),
}));
