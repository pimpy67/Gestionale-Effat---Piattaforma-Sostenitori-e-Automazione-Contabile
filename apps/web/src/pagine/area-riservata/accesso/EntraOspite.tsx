import { IonButton } from "@ionic/react";
import { useTranslation } from "react-i18next";
import { Navigate, useLocation, useSearchParams } from "react-router-dom";
import { Avviso } from "../../../componenti/Avviso";
import { Caricamento } from "../../../componenti/Caricamento";
import { PaginaModulo } from "../../../componenti/PaginaModulo";
import { api } from "../../../servizi/api";
import { richiestaDa } from "../../../sessione/ritorno";
import { useEntraConLink } from "../../../sessione/useEntraConLink";

const entraComeOspite = (token: string) => api.POST("/api/v1/auth/ospite/accesso", { body: { token } });

// Il link dell'email "Entra nella vetrina": apre l'accesso ospite senza password (FR-REG-05).
// Link scaduto o già usato: se ne chiede un altro con la stessa email.
export default function EntraOspite() {
  const { t } = useTranslation();
  const [parametri] = useSearchParams();
  const { pathname } = useLocation();
  const token = parametri.get("token");
  const { errore, pronto } = useEntraConLink(token, entraComeOspite);

  // Ionic tiene viva questa pagina: fuori da /ospite l'indirizzo non ha più la richiesta, e si finirebbe sull'elenco.
  if (pronto && pathname !== "/ospite") return null;

  // L'ospite vede la vetrina, o la richiesta da cui era partito (SOS-03 AC-02).
  const richiesta = richiestaDa(parametri.get("richiesta"));
  if (pronto) return <Navigate to={richiesta ? `/vetrina/${richiesta}` : "/vetrina"} replace />;

  if (token && !errore) {
    return (
      <PaginaModulo titolo={t("ospite.titolo")}>
        <Caricamento testo={t("ospite.inCorso")} />
      </PaginaModulo>
    );
  }

  return (
    <PaginaModulo titolo={t("ospite.titolo")}>
      <h1>{t("ospite.titolo")}</h1>
      <Avviso tipo="errore">{errore ?? t("ospite.linkMancante")}</Avviso>
      <IonButton expand="block" routerLink="/benvenuto" routerDirection="root">
        {t("ospite.chiediNuovo")}
      </IonButton>
    </PaginaModulo>
  );
}
