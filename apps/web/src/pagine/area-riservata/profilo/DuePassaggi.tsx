import { IonButton } from "@ionic/react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { CampoTesto } from "../../../componenti/CampoTesto";
import { CodiceQr } from "../../../componenti/CodiceQr";
import { Avviso } from "../../../componenti/Avviso";
import { api, type Schemi } from "../../../servizi/api";
import { useInvio } from "../../../servizi/useInvio";
import { type Profilo, useSessione } from "../../../sessione/ContestoSessione";
import { ModuloProfilo } from "./ModuloProfilo";

// La verifica in due passaggi: facoltativa per chi dona, obbligatoria per amministratori e volontari (FR-SEC-01).
export function DuePassaggi({ profilo }: { profilo: Profilo }) {
  const { t } = useTranslation();
  const { aggiornaProfilo } = useSessione();
  const invio = useInvio();
  const [chiave, setChiave] = useState<Schemi["AttivazioneRisposta"] | null>(null);
  const [disattiva, setDisattiva] = useState(false);
  const [codice, setCodice] = useState("");
  const attiva = profilo.duePassaggiAttiva === true;
  const obbligatoria = profilo.ruoli.some((r) => r === "amministratore" || r === "volontario");

  async function inizia() {
    const esito = await invio.invia(() => api.POST("/api/v1/me/due-passaggi"));
    if (esito.ok && esito.data) setChiave(esito.data);
  }

  async function conferma() {
    const body = { codice: codice.trim() };
    const esito = await invio.invia(() => (attiva ? api.POST("/api/v1/me/due-passaggi/disattivazione", { body }) : api.POST("/api/v1/me/due-passaggi/conferma", { body })));
    if (!esito.ok) return;
    setChiave(null);
    setDisattiva(false);
    setCodice("");
    void aggiornaProfilo();
  }

  const titolo = t("profilo.duePassaggi.titolo");
  const campo = <CampoTesto etichetta={t("accesso.codice.etichetta")} valore={codice} cambia={setCodice} name="codice" inputmode="numeric" autocomplete="one-time-code" maxlength={6} errore={invio.campi.codice} />;

  if (chiave && !attiva) {
    return (
      <ModuloProfilo titolo={titolo} salva={t("profilo.duePassaggi.conferma")} {...invio} invia={() => void conferma()}>
        <p>{t("profilo.duePassaggi.aggiungi")}</p>
        <p className="segreto" aria-label={t("accesso.attivazione.segreto")}>
          {chiave.segreto}
        </p>
        <CodiceQr testo={chiave.indirizzoOtpauth} />
        <p>
          <a href={chiave.indirizzoOtpauth}>{t("accesso.attivazione.apriApp")}</a>
        </p>
        <p>{t("accesso.attivazione.poi")}</p>
        {campo}
      </ModuloProfilo>
    );
  }
  if (disattiva && attiva) {
    return (
      <ModuloProfilo titolo={titolo} salva={t("profilo.duePassaggi.confermaDisattiva")} {...invio} invia={() => void conferma()}>
        <p>{t("profilo.duePassaggi.codicePerDisattivare")}</p>
        {campo}
      </ModuloProfilo>
    );
  }
  return (
    <section className="pagina-modulo" aria-label={titolo}>
      <h2>{titolo}</h2>
      <p>{t(attiva ? "profilo.duePassaggi.attiva" : "profilo.duePassaggi.spiega")}</p>
      {invio.errore && <Avviso tipo="errore">{invio.errore}</Avviso>}
      {attiva && obbligatoria && <p className="nota">{t("profilo.duePassaggi.obbligatoria")}</p>}
      {!attiva && (
        <IonButton fill="outline" disabled={invio.inCorso} onClick={() => void inizia()}>
          {t("profilo.duePassaggi.inizia")}
        </IonButton>
      )}
      {attiva && !obbligatoria && (
        <IonButton fill="outline" onClick={() => setDisattiva(true)}>
          {t("profilo.duePassaggi.disattiva")}
        </IonButton>
      )}
    </section>
  );
}
