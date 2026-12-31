import { IonButton, IonCheckbox } from "@ionic/react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Avviso } from "../../componenti/Avviso";
import { ComeFunziona } from "./ComeFunziona";
import type { Metodo } from "./usePagamento";

// La regola da accettare e i due modi di pagare: prima la carta, poi il bonifico (FR-PAG-01).
export function ScegliMetodo({ aperta = false, inCorso, errore, paga }: { aperta?: boolean; inCorso: boolean; errore: string | null; paga: (metodo: Metodo) => void }) {
  const { t } = useTranslation();
  const [accettata, setAccettata] = useState(false);
  return (
    <>
      <ComeFunziona aperto={aperta} />
      <IonCheckbox className="casella-modulo" labelPlacement="end" justify="start" checked={accettata} onIonChange={(e) => setAccettata(e.detail.checked)}>
        {t("dona.accetto")}
      </IonCheckbox>
      {errore && <Avviso tipo="errore">{errore}</Avviso>}
      <p>{t("dona.spiegaCarta")}</p>
      <IonButton color="secondary" disabled={!accettata || inCorso} onClick={() => paga("carta")}>
        {t("dona.paga")}
      </IonButton>
      <p>{t("dona.spiegaBonifico")}</p>
      <IonButton fill="outline" disabled={!accettata || inCorso} onClick={() => paga("bonifico")}>
        {t("dona.conferma")}
      </IonButton>
    </>
  );
}
