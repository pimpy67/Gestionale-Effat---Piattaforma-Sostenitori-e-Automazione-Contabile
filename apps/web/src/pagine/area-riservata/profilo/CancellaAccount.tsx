import { IonButton } from "@ionic/react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Avviso } from "../../../componenti/Avviso";
import { api } from "../../../servizi/api";
import { useInvio } from "../../../servizi/useInvio";

// La richiesta va all'amministratore; prima di confermare si legge che cosa resta per legge (SOS-09 AC-05).
export function CancellaAccount() {
  const { t } = useTranslation();
  const invio = useInvio();
  const [fase, setFase] = useState<"chiusa" | "conferma" | "inviata">("chiusa");

  async function chiedi() {
    const esito = await invio.invia(() => api.POST("/api/v1/me/richiesta-cancellazione"));
    if (esito.ok) setFase("inviata");
  }

  return (
    <section className="pagina-modulo" aria-label={t("profilo.cancella.titolo")}>
      <h2>{t("profilo.cancella.titolo")}</h2>
      <p>{t("profilo.cancella.spiega")}</p>
      {invio.errore && <Avviso tipo="errore">{invio.errore}</Avviso>}
      {fase === "inviata" && <Avviso tipo="successo">{t("profilo.cancella.inviata")}</Avviso>}
      {fase === "chiusa" && (
        <IonButton fill="clear" color="danger" onClick={() => setFase("conferma")}>
          {t("profilo.cancella.chiedi")}
        </IonButton>
      )}
      {fase === "conferma" && (
        <>
          <p>
            <strong>{t("profilo.cancella.sicuro")}</strong>
          </p>
          <IonButton color="danger" disabled={invio.inCorso} onClick={() => void chiedi()}>
            {t("profilo.cancella.conferma")}
          </IonButton>
          <IonButton fill="clear" onClick={() => setFase("chiusa")}>
            {t("profilo.cancella.no")}
          </IonButton>
        </>
      )}
    </section>
  );
}
