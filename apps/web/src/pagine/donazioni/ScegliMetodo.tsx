import { IonButton, IonCheckbox } from "@ionic/react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Avviso } from "../../componenti/Avviso";
import { Caricamento } from "../../componenti/Caricamento";
import { api } from "../../servizi/api";
import { useLettura } from "../../servizi/useLettura";
import { ComeFunziona } from "./ComeFunziona";
import type { Metodo } from "./usePagamento";

// La regola da accettare e i modi di pagare attivi: prima la carta, poi il bonifico (FR-PAG-01).
export function ScegliMetodo({ aperta = false, inCorso, errore, paga }: { aperta?: boolean; inCorso: boolean; errore: string | null; paga: (metodo: Metodo) => void }) {
  const { t } = useTranslation();
  const [accettata, setAccettata] = useState(false);
  const metodi = useLettura(() => api.GET("/api/v1/checkout"), "metodi");
  // Se non si riesce a sapere quali sono attivi si mostrano tutti: a rispondere è comunque l'API.
  const attivi = metodi.dati ?? (metodi.errore ? { carta: true, bonifico: true } : null);
  if (!attivi) return <Caricamento testo={t("comune.caricamento")} />;
  if (!attivi.carta && !attivi.bonifico) return <Avviso tipo="attenzione">{t("dona.nonAttivi")}</Avviso>;
  return (
    <>
      <ComeFunziona aperto={aperta} />
      <IonCheckbox className="casella-modulo" labelPlacement="end" justify="start" checked={accettata} onIonChange={(e) => setAccettata(e.detail.checked)}>
        {t("dona.accetto")}
      </IonCheckbox>
      {errore && <Avviso tipo="errore">{errore}</Avviso>}
      {attivi.carta && (
        <>
          <p>{t("dona.spiegaCarta")}</p>
          <IonButton color="secondary" disabled={!accettata || inCorso} onClick={() => paga("carta")}>
            {t("dona.paga")}
          </IonButton>
        </>
      )}
      {attivi.bonifico && (
        <>
          <p>{t(attivi.carta ? "dona.spiegaBonifico" : "dona.spiegaSoloBonifico")}</p>
          <IonButton fill="outline" disabled={!accettata || inCorso} onClick={() => paga("bonifico")}>
            {t("dona.conferma")}
          </IonButton>
        </>
      )}
    </>
  );
}
