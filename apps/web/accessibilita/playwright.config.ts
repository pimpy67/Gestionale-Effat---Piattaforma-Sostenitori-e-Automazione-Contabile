import { defineConfig } from "@playwright/test";

// Accessibilità delle pagine dei sostenitori (NFR-10, cap. 14.3): npm run web:accessibilita.
// Prova l'app compilata, con la sua API: porte diverse da quelle dello sviluppo, così non si toccano.
// Prima servono un database di prova e i dati: vedi il README.
const API = "http://localhost:3001";
const APP = "http://localhost:4174";

export default defineConfig({
  testDir: ".",
  testMatch: "*.prova.ts",
  outputDir: "../node_modules/.cache/accessibilita",
  timeout: 120_000,
  forbidOnly: Boolean(process.env.CI),
  reporter: "list",
  use: { baseURL: APP, serviceWorkers: "block", locale: "it-IT" },
  projects: [
    { name: "telefono", use: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } },
    { name: "computer", use: { viewport: { width: 1280, height: 900 } } },
  ],
  webServer: [
    {
      command: "node ../../api/dist/main.js",
      url: `${API}/api/v1/salute`,
      env: { PORT: "3001", LIMITE_TENTATIVI_IP: "1000" }, // ogni pagina aperta rinnova la sessione
    },
    { command: "npx vite preview --port 4174 --strictPort", cwd: "..", url: APP, env: { API_LOCALE: API } },
  ],
});
