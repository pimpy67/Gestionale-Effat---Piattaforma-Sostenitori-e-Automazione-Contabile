import { IonButton } from "@ionic/react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Avviso } from "../../../componenti/Avviso";
import { api, type Schemi } from "../../../servizi/api";
import { useInvio } from "../../../servizi/useInvio";
import { type Profilo, useSessione } from "../../../sessione/ContestoSessione";

// Collega il proprio Telegram al bot dell'associazione, con un codice che vale 10 minuti (VOL-04 AC-01).
export function CollegaTelegram({ profilo }: { profilo: Profilo }) {
  const { t } = useTranslation();
  const { aggiornaProfilo } = useSessione();
  const invio = useInvio();
  const [codice, setCodice] = useState<Schemi["CodiceTelegramRisposta"] | null>(null);
  const collegato = profilo.telegramCollegato === true;

  async function crea() {
    const esito = await invio.invia(() => api.POST("/api/v1/me/telegram"));
    if (esito.ok && esito.data) setCodice(esito.data);
  }
  async function scollega() {
    const esito = await invio.invia(() => api.DELETE("/api/v1/me/telegram"));
    if (esito.ok) void aggiornaProfilo();
  }
  async function controlla() {
    setCodice(null);
    await aggiornaProfilo();
  }

  const titolo = t("profilo.telegram.titolo");
  return (
    <section className="pagina-modulo" aria-label={titolo}>
      <h2>{titolo}</h2>
      <p>{t(collegato ? "profilo.telegram.collegato" : "profilo.telegram.spiega")}</p>
      {invio.errore && <Avviso tipo="errore">{invio.errore}</Avviso>}
      {codice && !collegato && (
        <>
          <p>{t("profilo.telegram.scrivi")}</p>
          <p className="segreto">/collega {codice.codice}</p>
          <p className="nota">{t("profilo.telegram.scade", { ora: new Date(codice.scadeIl).toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit" }) })}</p>
          <IonButton fill="outline" onClick={() => void controlla()}>
            {t("profilo.telegram.fatto")}
          </IonButton>
        </>
      )}
      {!codice && !collegato && (
        <IonButton fill="outline" disabled={invio.inCorso} onClick={() => void crea()}>
          {t("profilo.telegram.crea")}
        </IonButton>
      )}
      {collegato && (
        <IonButton fill="outline" color="danger" disabled={invio.inCorso} onClick={() => void scollega()}>
          {t("profilo.telegram.scollega")}
        </IonButton>
      )}
    </section>
  );
}
