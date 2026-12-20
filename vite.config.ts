import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import tailwind from "@tailwindcss/vite";
export default defineConfig({
  build: {
    rollupOptions: {
      output: { manualChunks: { catalog: ["./database/seeds/catalog.json"] } },
    },
  },
  plugins: [react(), tailwind()],
  test: { include: ["tests/*.test.ts"] },
  server: { proxy: { "/api": "http://127.0.0.1:8787" } },
});
