import { setupIonicReact } from "@ionic/react";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./traduzioni";

/* Stili di base di Ionic */
import "@ionic/react/css/core.css";
import "@ionic/react/css/normalize.css";
import "@ionic/react/css/structure.css";
import "@ionic/react/css/typography.css";
import "@ionic/react/css/padding.css";

/* I caratteri li serve l'app stessa, senza chiamate a servizi esterni (GDPR) */
import "@fontsource/inter/400.css";
import "@fontsource/inter/600.css";
import "@fontsource/plus-jakarta-sans/600.css";
import "@fontsource/plus-jakarta-sans/700.css";

/* Colori e stile di Effatà */
import "./tema/variabili.css";
import "./tema/stile.css";

setupIonicReact();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

// Solo nella versione pubblicata: in sviluppo confonderebbe gli aggiornamenti di Vite.
if (import.meta.env.PROD && "serviceWorker" in navigator) {
  window.addEventListener("load", () => void navigator.serviceWorker.register("/sw.js").catch(() => undefined)); // senza, l'app funziona lo stesso
}
