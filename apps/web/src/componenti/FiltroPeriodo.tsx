import { IonButton } from "@ionic/react";
import { useId, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import type { useScarica } from "../servizi/scarica";
import { Avviso } from "./Avviso";

export interface Periodo {
  dal?: string;
  al?: string;
}

// Sopra un elenco: il periodo da guardare e, per l'amministratore, il file per Excel (FR-REP-01).
export function FiltroPeriodo({ etichetta, scegli, file, scarica }: { etichetta: string; scegli: (periodo: Periodo) => void; file: ReturnType<typeof useScarica>; scarica?: () => void }) {
  const { t } = useTranslation();
  const id = useId();
  const [dal, setDal] = useState("");
  const [al, setAl] = useState("");

  function applica(evento: FormEvent) {
    evento.preventDefault();
    scegli({ dal: dal || undefined, al: al || undefined });
  }
  function togli() {
    setDal("");
    setAl("");
    scegli({});
  }

  return (
    <>
      <form className="filtri-vetrina filtro-periodo" aria-label={etichetta} noValidate onSubmit={applica}>
        <div className="campo-file">
          <label htmlFor={`${id}-dal`}>{t("filtro.dal", { che: etichetta })}</label>
          <input id={`${id}-dal`} type="date" value={dal} onChange={(e) => setDal(e.target.value)} />
        </div>
        <div className="campo-file">
          <label htmlFor={`${id}-al`}>{t("filtro.al")}</label>
          <input id={`${id}-al`} type="date" value={al} onChange={(e) => setAl(e.target.value)} />
        </div>
        <IonButton type="submit" fill="outline">
          {t("filtro.applica")}
        </IonButton>
        {(dal || al) && (
          <IonButton fill="clear" onClick={togli}>
            {t("filtro.togli")}
          </IonButton>
        )}
        {scarica && (
          <IonButton fill="outline" disabled={file.inCorso} onClick={scarica}>
            {t("vista.elenco.scarica")}
          </IonButton>
        )}
      </form>
      {file.errore && <Avviso tipo="errore">{file.errore}</Avviso>}
    </>
  );
}
