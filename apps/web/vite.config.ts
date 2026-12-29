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
      "/api": process.env.API_LOCALE ?? "http://localhost:3000",
    },
  },
  build: {
    rolldownOptions: {
      treeshake: {
        // Ionic non dichiara che i componenti si possono scartare: senza questa regola entrerebbero tutti,
        // anche calendario e menu che non usiamo, cioè metà del peso dell'app (NFR-11).
        moduleSideEffects: [{ test: /@ionic\/core\/components\/ion-[\w-]+\.js$/, sideEffects: false }],
      },
    },
  },
  test: {
    environment: "jsdom",
    include: ["src/**/*.test.{ts,tsx}"], // le prove di accessibilità girano con Playwright
    setupFiles: ["./src/test/preparazione.ts"],
  },
});
