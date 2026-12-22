import { IonButton } from "@ionic/react";
import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Navigate, useSearchParams } from "react-router-dom";
import { Avviso } from "../../../componenti/Avviso";
import { CampoTesto } from "../../../componenti/CampoTesto";
import { Caricamento } from "../../../componenti/Caricamento";
import { PaginaModulo } from "../../../componenti/PaginaModulo";
import { api } from "../../../servizi/api";
import { useInvio } from "../../../servizi/useInvio";
import { useEntraConLink } from "../../../sessione/useEntraConLink";

const conferma = (token: string) => api.POST("/api/v1/auth/conferma-email", { body: { token } });

// Il link dell'email di conferma: attiva l'account ed entra nell'area riservata (SOS-01 AC-02).
// Se il link è scaduto o già usato si può chiederne uno nuovo (AC-06).
export default function ConfermaEmail() {
  const { t } = useTranslation();
  const [parametri] = useSearchParams();
  const token = parametri.get("token");
  const { errore, pronto } = useEntraConLink(token, conferma);
  const nuovoInvio = useInvio();
  const [email, setEmail] = useState("");
  const [inviato, setInviato] = useState<string | null>(null);

  if (pronto) return <Navigate to="/area-riservata" replace />;

  async function chiediNuovoLink(evento: FormEvent) {
    evento.preventDefault();
    const esito = await nuovoInvio.invia(() => api.POST("/api/v1/auth/conferma-email/nuovo-invio", { body: { email } }));
    if (esito.ok) setInviato(esito.data?.messaggio ?? t("registrazione.controllaEmail"));
  }

  if (token && !errore) {
    return (
      <PaginaModulo titolo={t("confermaEmail.titolo")}>
        <Caricamento testo={t("confermaEmail.inCorso")} />
      </PaginaModulo>
    );
  }

  return (
    <PaginaModulo titolo={t("confermaEmail.titolo")}>
      <h1>{t("confermaEmail.titolo")}</h1>
      <Avviso tipo="errore">{errore ?? t("confermaEmail.linkMancante")}</Avviso>
      {inviato ? (
        <Avviso tipo="successo">{inviato}</Avviso>
      ) : (
        <form onSubmit={chiediNuovoLink} noValidate>
          <p>{t("confermaEmail.chiediNuovo")}</p>
          {nuovoInvio.errore && <Avviso tipo="errore">{nuovoInvio.errore}</Avviso>}
          <CampoTesto
            etichetta={t("campi.email")}
            valore={email}
            cambia={setEmail}
            errore={nuovoInvio.campi.email}
            type="email"
            autocomplete="email"
            name="email"
          />
          <IonButton type="submit" expand="block" disabled={nuovoInvio.inCorso}>
            {t("confermaEmail.inviaNuovo")}
          </IonButton>
        </form>
      )}
    </PaginaModulo>
  );
}
