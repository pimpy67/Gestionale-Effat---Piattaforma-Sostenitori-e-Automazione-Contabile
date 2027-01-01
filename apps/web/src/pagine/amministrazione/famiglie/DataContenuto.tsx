import { IonButton } from "@ionic/react";
import { useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { Avviso } from "../../../componenti/Avviso";
import { api, type Schemi } from "../../../servizi/api";
import { dataLeggibile, oggi } from "../../../servizi/date";
import { useInvio } from "../../../servizi/useInvio";

// La data a cui si riferisce ciò che si carica (FR-FOTO-02): vuota vale il giorno del caricamento.
export function CampoData({ valore, cambia }: { valore: string; cambia: (data: string) => void }) {
  const { t } = useTranslation();
  const id = useId();
  return (
    <div className="campo-file">
      <label htmlFor={id}>{t("famiglie.data.campo")}</label>
      <input id={id} type="date" max={oggi()} value={valore} onChange={(e) => cambia(e.target.value)} />
    </div>
  );
}

// La data di un contenuto già caricato, che l'amministratore può correggere.
export function DataCorreggibile({ contenuto, di, fatto }: { contenuto: Pick<Schemi["ContenutoRisposta"], "id" | "data">; di: string; fatto: () => Promise<void> }) {
  const { t } = useTranslation();
  const { invia, inCorso, errore } = useInvio();
  const [nuova, setNuova] = useState<string | null>(null);
  const id = useId();

  async function salva() {
    const esito = await invia(() => api.PATCH("/api/v1/media/{id}", { params: { path: { id: contenuto.id } }, body: { data: nuova! } }));
    if (!esito.ok) return;
    setNuova(null);
    await fatto();
  }

  if (nuova === null) {
    return (
      <span className="nota">
        {dataLeggibile(contenuto.data)}{" "}
        <IonButton size="small" fill="clear" aria-label={t("famiglie.data.correggiDi", { di })} onClick={() => setNuova(contenuto.data)}>
          {t("famiglie.data.correggi")}
        </IonButton>
      </span>
    );
  }
  return (
    <div className="campo-file">
      {errore && <Avviso tipo="errore">{errore}</Avviso>}
      <label htmlFor={id}>{t("famiglie.data.di", { di })}</label>
      <input id={id} type="date" max={oggi()} value={nuova} onChange={(e) => setNuova(e.target.value)} />
      <IonButton size="small" disabled={!nuova || inCorso} onClick={() => void salva()}>
        {t("famiglie.data.salva")}
      </IonButton>
      <IonButton size="small" fill="clear" onClick={() => setNuova(null)}>
        {t("comune.annulla")}
      </IonButton>
    </div>
  );
}
