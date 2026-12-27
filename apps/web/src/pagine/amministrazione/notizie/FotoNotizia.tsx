import { IonButton } from "@ionic/react";
import { useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { Avviso } from "../../../componenti/Avviso";
import { api, type Schemi } from "../../../servizi/api";
import { useInvio } from "../../../servizi/useInvio";
import { FotoVetrina } from "../../vetrina/FotoVetrina";

interface Proprieta {
  notizia: Schemi["NotiziaRisposta"];
  url: string | undefined;
  aggiorna: () => Promise<void>;
}

// La foto di una notizia (FR-INF-01): del viaggio, del villaggio, della scuola. Chi la carica conferma che
// non ci sono minori riconoscibili senza consenso (FR-CON-01).
export function FotoNotizia({ notizia, url, aggiorna }: Proprieta) {
  const { t } = useTranslation();
  const id = useId();
  const invio = useInvio();
  const [file, setFile] = useState<File | null>(null);
  const [conferma, setConferma] = useState(false);
  const [versione, setVersione] = useState(0); // svuota il campo del file dopo il caricamento
  const percorso = { params: { path: { id: notizia.id } } };

  async function carica() {
    if (!file) return;
    const corpo = new FormData();
    corpo.append("senzaMinori", String(conferma));
    corpo.append("file", file);
    const esito = await invio.invia(() => api.POST("/api/v1/notizie/{id}/foto", { ...percorso, body: corpo as never }));
    if (!esito.ok) return;
    setFile(null);
    setConferma(false);
    setVersione((v) => v + 1);
    await aggiorna();
  }

  async function togli() {
    const esito = await invio.invia(() => api.DELETE("/api/v1/notizie/{id}/foto", percorso));
    if (esito.ok) await aggiorna();
  }

  return (
    <section aria-label={t("notizie.foto.titolo", { titolo: notizia.titolo })}>
      {notizia.fotoId && (
        <div className="foto-notizia">
          <FotoVetrina url={url} descrizione={t("notizie.foto.alt", { titolo: notizia.titolo })} />
          <IonButton size="small" fill="clear" disabled={invio.inCorso} onClick={() => void togli()}>
            {t("notizie.foto.togli")}
          </IonButton>
        </div>
      )}
      <div className="campo-file">
        <label htmlFor={id}>{t(notizia.fotoId ? "notizie.foto.sostituisci" : "notizie.foto.scegli")}</label>
        <input key={versione} id={id} type="file" accept="image/jpeg,image/png" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
      </div>
      {file && (
        <>
          <label>
            <input type="checkbox" checked={conferma} onChange={(e) => setConferma(e.target.checked)} /> {t("notizie.foto.conferma")}
          </label>
          <div>
            <IonButton size="small" disabled={!conferma || invio.inCorso} onClick={() => void carica()}>
              {t("notizie.foto.carica")}
            </IonButton>
          </div>
        </>
      )}
      {invio.errore && <Avviso tipo="errore">{invio.errore}</Avviso>}
    </section>
  );
}
