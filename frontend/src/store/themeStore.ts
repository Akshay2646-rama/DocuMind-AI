import { create } from "zustand";
import { persist } from "zustand/middleware";

type Theme = "dark" | "light";

interface ThemeState {
  theme: Theme;
  toggle: () => void;
}

/** Adds or removes the "dark" class on <html>; CSS variables do the rest. */
function applyTheme(theme: Theme) {
  document.documentElement.classList.toggle("dark", theme === "dark");
}

export const useThemeStore = create<ThemeState>()(
  persist(
    (set, get) => ({
      theme: "dark",
      toggle: () => {
        const next = get().theme === "dark" ? "light" : "dark";
        applyTheme(next);
        set({ theme: next });
      },
    }),
    {
      name: "documind-theme",
      // After reading the saved theme on page load, apply it.
      onRehydrateStorage: () => (state) => applyTheme(state?.theme ?? "dark"),
    },
  ),
);
