import { IonButton } from "@ionic/react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Avviso } from "../../componenti/Avviso";
import { api, type Schemi } from "../../servizi/api";
import { useInvio } from "../../servizi/useInvio";

// Ripensarci prima del bonifico (SOS-05 AC-08): chiede conferma, perché chi ha già pagato deve caricare la quietanza.
export function AnnullaDonazione({ id, annullata }: { id: string; annullata: (d: Schemi["DonazioneRisposta"]) => void }) {
  const { t } = useTranslation();
  const invio = useInvio();
  const [chiede, setChiede] = useState(false);

  async function annulla() {
    const esito = await invio.invia(() => api.POST("/api/v1/me/donazioni/{id}/annullamento", { params: { path: { id } } }));
    if (esito.ok && esito.data) annullata(esito.data);
  }

  return (
    <section aria-label={t("donazioni.annulla.titolo")}>
      <h2>{t("donazioni.annulla.titolo")}</h2>
      <p>{t("donazioni.annulla.spiegazione")}</p>
      {invio.errore && <Avviso tipo="errore">{invio.errore}</Avviso>}
      {chiede ? (
        <>
          <IonButton color="danger" disabled={invio.inCorso} onClick={() => void annulla()}>
            {t("donazioni.annulla.conferma")}
          </IonButton>
          <IonButton fill="clear" onClick={() => setChiede(false)}>
            {t("donazioni.annulla.tieni")}
          </IonButton>
        </>
      ) : (
        <IonButton fill="outline" onClick={() => setChiede(true)}>
          {t("donazioni.annulla.apri")}
        </IonButton>
      )}
    </section>
  );
}
