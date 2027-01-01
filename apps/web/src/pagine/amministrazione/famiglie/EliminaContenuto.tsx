import { IonButton } from "@ionic/react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Avviso } from "../../../componenti/Avviso";
import { api } from "../../../servizi/api";
import { useInvio } from "../../../servizi/useInvio";

// Elimina una notizia o una pagella, solo dopo la conferma: non si recupera dal gestionale. Solo per l'amministratore.
export function EliminaContenuto({ id, di, fatto }: { id: string; di: string; fatto: () => Promise<void> }) {
  const { t } = useTranslation();
  const { invia, inCorso, errore } = useInvio();
  const [chiedi, setChiedi] = useState(false);

  async function elimina() {
    const esito = await invia(() => api.DELETE("/api/v1/media/{id}", { params: { path: { id } } }));
    if (esito.ok) await fatto();
  }

  if (!chiedi) {
    return (
      <IonButton size="small" fill="clear" color="danger" aria-label={t("famiglie.elimina.apri", { di })} onClick={() => setChiedi(true)}>
        {t("interventi.elimina")}
      </IonButton>
    );
  }
  return (
    <div role="group" aria-label={t("famiglie.elimina.apri", { di })}>
      <p>{t("famiglie.elimina.spiega", { di })}</p>
      {errore && <Avviso tipo="errore">{errore}</Avviso>}
      <IonButton size="small" color="danger" disabled={inCorso} onClick={() => void elimina()}>
        {t("interventi.eliminaDavvero")}
      </IonButton>
      <IonButton size="small" fill="clear" onClick={() => setChiedi(false)}>
        {t("comune.annulla")}
      </IonButton>
    </div>
  );
}
