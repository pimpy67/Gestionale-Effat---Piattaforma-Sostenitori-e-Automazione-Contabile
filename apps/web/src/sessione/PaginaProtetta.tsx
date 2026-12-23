import { IonSpinner } from "@ionic/react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Navigate, useLocation } from "react-router-dom";
import { useSessione } from "./ContestoSessione";
import { conRitorno } from "./ritorno";

// Una pagina riservata: chi non ha fatto l'accesso va su /accesso e poi torna qui (SOS-01 AC-02).
// Nasconde solo la pagina: i permessi veri li controlla sempre l'API (NFR-07).
export function PaginaProtetta({ children }: { children: ReactNode }) {
  const { stato } = useSessione();
  const posizione = useLocation();
  const { t } = useTranslation();

  if (stato.fase === "avvio") {
    return (
      <div className="caricamento-pagina" role="status">
        <IonSpinner aria-hidden="true" />
        <span className="solo-lettori">{t("comune.caricamento")}</span>
      </div>
    );
  }
  if (stato.fase === "anonimo") {
    // Più pagine riservate possono restare vive insieme: basta che una porti all'accesso.
    if (posizione.pathname === "/accesso") return null;
    return <Navigate to={conRitorno("/accesso", posizione.pathname + posizione.search)} replace />;
  }
  return <>{children}</>;
}
