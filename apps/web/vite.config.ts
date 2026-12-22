import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

// In sviluppo l'app gira su http://localhost:5173 (APP_URL nel .env) e passa le chiamate
// /api all'API su http://localhost:3000: stessa origine, così il cookie del token di rinnovo
// (SameSite=Strict, cap. 13.1) funziona senza CORS. In produzione lo stesso lo fa Traefik.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    strictPort: true,
    proxy: {
      "/api": "http://localhost:3000",
    },
  },
  test: {
    environment: "jsdom",
    setupFiles: ["./src/test/preparazione.ts"],
  },
});
