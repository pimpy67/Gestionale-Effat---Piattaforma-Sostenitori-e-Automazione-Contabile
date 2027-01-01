import { IonButton } from "@ionic/react";
import { useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { Avviso } from "../../../componenti/Avviso";
import { api, type Schemi } from "../../../servizi/api";
import { useInvio } from "../../../servizi/useInvio";
import { useLinkFoto } from "../../../servizi/useLinkFoto";
import { FotoVetrina } from "../../vetrina/FotoVetrina";

interface Proprieta {
  categoria: Schemi["CategoriaRisposta"];
  aggiorna: () => Promise<void>;
}

// La foto di una categoria, per la vetrina e per la cartolina da regalare (FR-CAT-02, FR-CAT-03).
// Chi la carica conferma che c'è la liberatoria delle persone riconoscibili.
export function FotoCategoria({ categoria, aggiorna }: Proprieta) {
  const { t } = useTranslation();
  const id = useId();
  const invio = useInvio();
  const [file, setFile] = useState<File | null>(null);
  const [conferma, setConferma] = useState(false);
  const [versione, setVersione] = useState(0); // svuota il campo del file dopo il caricamento
  const link = useLinkFoto(categoria.fotoId ? [categoria.fotoId] : []);
  const percorso = { params: { path: { id: categoria.id } } };

  async function carica() {
    if (!file || !conferma) return;
    const corpo = new FormData();
    corpo.append("conLiberatoria", String(conferma));
    corpo.append("file", file);
    const esito = await invio.invia(() => api.POST("/api/v1/categorie/{id}/foto", { ...percorso, body: corpo as never }));
    if (!esito.ok) return;
    setFile(null);
    setConferma(false);
    setVersione((v) => v + 1);
    await aggiorna();
  }

  async function togli() {
    const esito = await invio.invia(() => api.DELETE("/api/v1/categorie/{id}/foto", percorso));
    if (esito.ok) await aggiorna();
  }

  return (
    <section className="pagina-modulo" aria-labelledby={`${id}-titolo`}>
      <h2 id={`${id}-titolo`}>{t("categorie.foto.titolo")}</h2>
      <p className="nota">{t("categorie.foto.nota")}</p>
      {categoria.fotoId && (
        <div className="foto-categoria">
          <FotoVetrina url={link[categoria.fotoId]} descrizione={t("categorie.foto.alt", { nome: categoria.nome })} />
          <IonButton size="small" fill="clear" disabled={invio.inCorso} onClick={() => void togli()}>
            {t("categorie.foto.togli")}
          </IonButton>
        </div>
      )}
      <div className="campo-file">
        <label htmlFor={id}>{t(categoria.fotoId ? "categorie.foto.sostituisci" : "categorie.foto.scegli")}</label>
        <input key={versione} id={id} type="file" accept="image/jpeg,image/png" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
      </div>
      {file && (
        <>
          <label>
            <input type="checkbox" checked={conferma} onChange={(e) => setConferma(e.target.checked)} /> {t("categorie.foto.conferma")}
          </label>
          <div>
            <IonButton size="small" disabled={!conferma || invio.inCorso} onClick={() => void carica()}>
              {t("categorie.foto.carica")}
            </IonButton>
          </div>
        </>
      )}
      {invio.errore && <Avviso tipo="errore">{invio.errore}</Avviso>}
    </section>
  );
}
