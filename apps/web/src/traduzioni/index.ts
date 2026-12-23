import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import informativa from "./informativa.it.json";
import it from "./it.json";

// Tutti i testi dell'interfaccia stanno nei file di traduzione, mai nel codice (NFR-13).
// Per ora solo l'italiano; l'inglese si aggiungerà con un file en.json.
void i18n.use(initReactI18next).init({
  resources: { it: { translation: { ...it, informativa } } },
  lng: "it",
  fallbackLng: "it",
  interpolation: { escapeValue: false }, // React protegge già dai caratteri speciali
});

export default i18n;
