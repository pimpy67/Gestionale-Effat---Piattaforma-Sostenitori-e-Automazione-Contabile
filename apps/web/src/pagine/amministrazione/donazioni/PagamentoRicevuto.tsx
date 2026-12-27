import { IonButton } from "@ionic/react";
import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Avviso } from "../../../componenti/Avviso";
import { CampoTesto } from "../../../componenti/CampoTesto";
import { api } from "../../../servizi/api";
import { oggi } from "../../../servizi/date";
import { inCentesimi, perCampo } from "../../../servizi/importi";
import { useInvio } from "../../../servizi/useInvio";

// Il bonifico è sul conto ma la quietanza manca (SOS-05 AC-09): importo e data come si leggono in banca.
export function PagamentoRicevuto({ donazione, registrato, chiudi }: { donazione: { id: string; importoCentesimi: number }; registrato: () => void; chiudi: () => void }) {
  const { t } = useTranslation();
  const invio = useInvio();
  const [importo, setImporto] = useState(perCampo(donazione.importoCentesimi));
  const [data, setData] = useState(oggi());
  const [errore, setErrore] = useState<string>();

  async function registra(evento: FormEvent) {
    evento.preventDefault();
    const importoCentesimi = inCentesimi(importo);
    setErrore(importoCentesimi ? undefined : t("donazioni.quietanza.importoNonValido"));
    if (!importoCentesimi) return;
    const esito = await invio.invia(() => api.POST("/api/v1/donazioni/{id}/pagamento-ricevuto", { params: { path: { id: donazione.id } }, body: { importoCentesimi, data } }));
    if (esito.ok) registrato();
  }

  return (
    <form className="pagina-modulo" aria-label={t("gestioneDonazioni.ricevuto")} noValidate onSubmit={(e) => void registra(e)}>
      <p>{t("gestioneDonazioni.spiegaRicevuto")}</p>
      <CampoTesto etichetta={t("donazioni.quietanza.importo")} valore={importo} cambia={setImporto} name="importoRicevuto" inputmode="decimal" errore={errore ?? invio.campi.importoCentesimi} />
      <CampoTesto etichetta={t("donazioni.quietanza.data")} valore={data} cambia={setData} name="dataRicevuto" type="date" errore={invio.campi.data} />
      {invio.errore && <Avviso tipo="errore">{invio.errore}</Avviso>}
      <IonButton type="submit" size="small" disabled={invio.inCorso}>
        {t("gestioneDonazioni.confermaRicevuto")}
      </IonButton>
      <IonButton size="small" fill="clear" onClick={chiudi}>
        {t("comune.annulla")}
      </IonButton>
    </form>
  );
}
