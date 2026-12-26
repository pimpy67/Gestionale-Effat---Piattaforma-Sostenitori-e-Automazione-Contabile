import { IonButton } from "@ionic/react";
import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Avviso } from "../../../componenti/Avviso";
import { CampoTesto } from "../../../componenti/CampoTesto";
import { api, type Schemi } from "../../../servizi/api";
import { useInvio } from "../../../servizi/useInvio";

interface Proprieta {
  bambino: Schemi["BambinoRisposta"];
  salvato: () => void;
  annulla: () => void;
}

// Uscita dal programma con data e motivo (AMM-02 AC-04): il bambino non si cancella e lo storico resta.
export function FormUscita({ bambino, salvato, annulla }: Proprieta) {
  const { t } = useTranslation();
  const [data, setData] = useState("");
  const [motivo, setMotivo] = useState("");
  const invio = useInvio();

  async function invia(evento: FormEvent) {
    evento.preventDefault();
    const esito = await invio.invia(() =>
      api.POST("/api/v1/famiglie/bambini/{bambinoId}/uscita", { params: { path: { bambinoId: bambino.id } }, body: { data, motivo: motivo.trim() } }),
    );
    if (esito.ok) salvato();
  }

  return (
    <form onSubmit={invia} noValidate aria-label={t("famiglie.uscita.titolo", { nome: bambino.nome })}>
      <p className="nota">{t("famiglie.uscita.nota")}</p>
      <CampoTesto etichetta={t("famiglie.uscita.data")} valore={data} cambia={setData} name="data" type="date" errore={invio.campi.data} />
      <CampoTesto etichetta={t("famiglie.uscita.motivo")} valore={motivo} cambia={setMotivo} name="motivo" maxlength={500} aiuto={t("famiglie.uscita.esempio")} errore={invio.campi.motivo} />
      {invio.errore && <Avviso tipo="errore">{invio.errore}</Avviso>}
      <IonButton type="submit" disabled={invio.inCorso}>
        {t("famiglie.uscita.conferma")}
      </IonButton>
      <IonButton fill="clear" disabled={invio.inCorso} onClick={annulla}>
        {t("comune.annulla")}
      </IonButton>
    </form>
  );
}
