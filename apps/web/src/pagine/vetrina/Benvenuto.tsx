import { IonButton, IonCheckbox } from "@ionic/react";
import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Link, useSearchParams } from "react-router-dom";
import { Avviso } from "../../componenti/Avviso";
import { CampoTesto } from "../../componenti/CampoTesto";
import { PaginaModulo } from "../../componenti/PaginaModulo";
import { api } from "../../servizi/api";
import { useInvio } from "../../servizi/useInvio";
import { useSessione } from "../../sessione/ContestoSessione";
import { conRitorno } from "../../sessione/ritorno";
import { TornaDopoAccesso } from "../../sessione/TornaDopoAccesso";
import { AvvisoChiuso } from "./AvvisoChiuso";

// Il link promozionale che la referente manda a chi vuole aiutare, sempre lo stesso (FR-REG-05):
// si lascia solo l'email, si prende visione dell'informativa e arriva un link per entrare
// nella vetrina come ospite, senza password.
export default function Benvenuto() {
  const { t } = useTranslation();
  const { stato } = useSessione();
  const { inCorso, errore, campi, invia } = useInvio();
  const [email, setEmail] = useState("");
  const [informativa, setInformativa] = useState(false);
  const [inviato, setInviato] = useState<string | null>(null);

  // Chi arriva dal link di una richiesta la ritrova dopo l'ingresso, anche dal link dell'email (SOS-03 AC-02).
  const [parametri] = useSearchParams();
  const ritorno = parametri.get("ritorno");
  const richiesta = ritorno?.match(/^\/vetrina\/(RIC-\d{4,10})$/)?.[1];

  // Chi è già entrato (ospite o registrato) va direttamente alla vetrina.
  if (stato.fase === "autenticato") return <TornaDopoAccesso da="/benvenuto" predefinito="/vetrina" />;

  async function inviaModulo(evento: FormEvent) {
    evento.preventDefault();
    const esito = await invia(() => api.POST("/api/v1/auth/ospite", { body: { email, presaVisioneInformativa: informativa, richiesta } }));
    // Stessa risposta per chi è già registrato: riceve invece il link all'accesso.
    if (esito.ok) setInviato(esito.data?.messaggio ?? t("registrazione.controllaEmail"));
  }

  return (
    <PaginaModulo titolo={t("benvenuto.titolo")}>
      <h1>{t("benvenuto.titolo")}</h1>
      <AvvisoChiuso />
      <p>{t("benvenuto.spiegazione")}</p>
      {inviato ? (
        <>
          <Avviso tipo="successo">{inviato}</Avviso>
          <p>{t("benvenuto.durataLink")}</p>
        </>
      ) : (
        <form onSubmit={inviaModulo} noValidate>
          {errore && <Avviso tipo="errore">{errore}</Avviso>}
          <CampoTesto etichetta={t("campi.email")} valore={email} cambia={setEmail} errore={campi.email} type="email" autocomplete="email" name="email" />
          <p>
            <Link to="/informativa-privacy">{t("registrazione.leggiInformativa")}</Link>
          </p>
          <IonCheckbox
            className="casella-modulo"
            checked={informativa}
            onIonChange={(evento) => setInformativa(evento.detail.checked)}
            labelPlacement="end"
            justify="start"
          >
            {t("registrazione.informativa")}
          </IonCheckbox>
          {campi.presaVisioneInformativa && <p className="errore-campo">{campi.presaVisioneInformativa}</p>}
          <IonButton type="submit" expand="block" disabled={inCorso}>
            {t("benvenuto.invia")}
          </IonButton>
        </form>
      )}
      <p className="collegamenti-modulo">
        {t("registrazione.haiAccount")} <Link to={ritorno ? conRitorno("/accesso", ritorno) : "/accesso"}>{t("registrazione.accedi")}</Link>
      </p>
    </PaginaModulo>
  );
}
