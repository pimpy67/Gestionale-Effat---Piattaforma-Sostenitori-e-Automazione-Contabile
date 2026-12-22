import { IonButton, IonSpinner } from "@ionic/react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Navigate, useSearchParams } from "react-router-dom";
import { Avviso } from "../../../componenti/Avviso";
import { CampoTesto } from "../../../componenti/CampoTesto";
import { PaginaModulo } from "../../../componenti/PaginaModulo";
import { api } from "../../../servizi/api";
import { useInvio } from "../../../servizi/useInvio";
import { useSessione } from "../../../sessione/ContestoSessione";

// Il link dell'email di conferma: attiva l'account ed entra nell'area riservata (SOS-01 AC-02).
// Se il link è scaduto o già usato si può chiederne uno nuovo (AC-06).
export default function ConfermaEmail() {
  const { t } = useTranslation();
  const { stato, entra } = useSessione();
  const [parametri] = useSearchParams();
  const token = parametri.get("token");
  const conferma = useInvio();
  const nuovoInvio = useInvio();
  const giaInviato = useRef(false);
  const [email, setEmail] = useState("");
  const [inviato, setInviato] = useState<string | null>(null);

  useEffect(() => {
    // Il link è monouso: in sviluppo React esegue gli effetti due volte, e la seconda
    // chiamata troverebbe il link già usato.
    if (!token || giaInviato.current) return;
    giaInviato.current = true;
    void conferma.invia(() => api.POST("/api/v1/auth/conferma-email", { body: { token } })).then((esito) => {
      if (esito.ok && esito.data) entra(esito.data);
    });
  }, [token, conferma.invia, entra]);

  if (stato.fase === "autenticato" && giaInviato.current) return <Navigate to="/area-riservata" replace />;

  async function chiediNuovoLink(evento: FormEvent) {
    evento.preventDefault();
    const esito = await nuovoInvio.invia(() => api.POST("/api/v1/auth/conferma-email/nuovo-invio", { body: { email } }));
    if (esito.ok) setInviato(esito.data?.messaggio ?? t("registrazione.controllaEmail"));
  }

  const linkNonValido = !token || conferma.errore;
  if (!linkNonValido) {
    return (
      <PaginaModulo titolo={t("confermaEmail.titolo")}>
        <div className="caricamento-pagina" role="status">
          <IonSpinner aria-hidden="true" />
          <span className="solo-lettori">{t("confermaEmail.inCorso")}</span>
        </div>
      </PaginaModulo>
    );
  }

  return (
    <PaginaModulo titolo={t("confermaEmail.titolo")}>
      <h1>{t("confermaEmail.titolo")}</h1>
      <Avviso tipo="errore">{conferma.errore ?? t("confermaEmail.linkMancante")}</Avviso>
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
