import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

/**
 * Vite configuration.
 *
 * The `proxy` entry forwards any request starting with /api from the
 * React dev server (port 5173) to the Express backend (port 3001).
 * This avoids CORS issues during local development.
 */
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      "/api": {
        target: "http://localhost:6000",
        changeOrigin: true,
      },
    },
  },
});
