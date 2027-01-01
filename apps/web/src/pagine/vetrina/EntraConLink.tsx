import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Navigate, useLocation } from "react-router-dom";
import { Avviso } from "../../componenti/Avviso";
import { Caricamento } from "../../componenti/Caricamento";
import { PaginaModulo } from "../../componenti/PaginaModulo";
import { api } from "../../servizi/api";
import { useSessione } from "../../sessione/ContestoSessione";
import { useEntraConLink } from "../../sessione/useEntraConLink";

const entraConLink = (token: string) => api.POST("/api/v1/auth/ospite/link", { body: { token } });

// Il link diretto alla vetrina: chi ce l'ha entra, senza email (FR-REG-08). Il token sta dopo "#".
export default function EntraConLink() {
  const { t } = useTranslation();
  const { hash, pathname } = useLocation();
  const [token] = useState(hash.slice(1));
  const { stato } = useSessione();
  // Chi è già entrato resta con il suo accesso: l'amministratore che prova il link non viene fatto uscire.
  const { errore } = useEntraConLink(stato.fase === "anonimo" ? token : null, entraConLink);

  if (pathname !== "/entra") return null; // Ionic tiene viva la pagina
  if (stato.fase === "autenticato") return <Navigate to="/vetrina" replace />;
  return (
    <PaginaModulo titolo={t("ospite.titolo")}>
      {token && !errore ? (
        <Caricamento testo={t("ospite.inCorso")} />
      ) : (
        <>
          <h1>{t("ospite.titolo")}</h1>
          <Avviso tipo="errore">{errore ?? t("entra.linkMancante")}</Avviso>
        </>
      )}
    </PaginaModulo>
  );
}
