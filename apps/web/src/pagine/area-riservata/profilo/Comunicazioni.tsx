import { IonCheckbox } from "@ionic/react";
import { useTranslation } from "react-i18next";
import { Avviso } from "../../../componenti/Avviso";
import { api } from "../../../servizi/api";
import { useInvio } from "../../../servizi/useInvio";
import { useLettura } from "../../../servizi/useLettura";

const SCELTE = ["novita", "promemoria", "newsletter"] as const;

// Le comunicazioni a scelta (FR-COM-01): ogni casella si salva appena la si tocca.
export function Comunicazioni() {
  const { t } = useTranslation();
  const { dati, setDati, errore } = useLettura(() => api.GET("/api/v1/me/preferenze"), "preferenze");
  const invio = useInvio();

  async function cambia(scelta: (typeof SCELTE)[number], vuole: boolean) {
    if (!dati || dati[scelta] === vuole) return;
    setDati({ ...dati, [scelta]: vuole });
    const esito = await invio.invia(() => api.PATCH("/api/v1/me/preferenze", { body: { [scelta]: vuole } }));
    setDati(esito.ok && esito.data ? esito.data : dati); // se non si è salvata torna com'era
  }

  const problema = invio.errore ?? errore;
  return (
    <section className="pagina-modulo" aria-label={t("profilo.comunicazioni.titolo")}>
      <h2>{t("profilo.comunicazioni.titolo")}</h2>
      {dati &&
        SCELTE.map((scelta) => (
          <IonCheckbox key={scelta} className="casella-modulo" labelPlacement="end" justify="start" checked={dati[scelta]} disabled={invio.inCorso} onIonChange={(e) => void cambia(scelta, e.detail.checked)}>
            {t(`profilo.comunicazioni.${scelta}`)}
          </IonCheckbox>
        ))}
      {problema && <Avviso tipo="errore">{problema}</Avviso>}
      <p className="nota">{t("profilo.comunicazioni.sempre")}</p>
    </section>
  );
}
