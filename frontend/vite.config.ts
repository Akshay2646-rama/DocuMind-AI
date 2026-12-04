import path from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// "@/..." points to src/, so imports stay short and never break when files move.
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: { "@": path.resolve(__dirname, "./src") },
  },
  server: { port: 5173 },
  // PDF.js is large but loads only on the workspace page
  build: { chunkSizeWarningLimit: 1600 },
});
