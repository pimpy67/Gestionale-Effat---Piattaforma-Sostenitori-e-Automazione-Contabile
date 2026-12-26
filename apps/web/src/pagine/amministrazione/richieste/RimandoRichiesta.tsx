import { IonButton } from "@ionic/react";
import { useId, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Avviso } from "../../../componenti/Avviso";
import { api, type Schemi } from "../../../servizi/api";
import { useInvio } from "../../../servizi/useInvio";

type Richiesta = Schemi["RichiestaRisposta"];

interface Proprieta {
  richiesta: Richiesta;
  amministratore: boolean;
  daSalvare: boolean; // con modifiche non salvate la correzione non è finita
  aggiorna: (richiesta: Richiesta) => void;
}

// La bozza torna al volontario con una nota, e da lui all'amministratore quando è corretta (AMM-01 AC-06).
export function RimandoRichiesta({ richiesta, amministratore, daSalvare, aggiorna }: Proprieta) {
  const { t } = useTranslation();
  const [nota, setNota] = useState("");
  const invio = useInvio();
  const idNota = useId();
  const percorso = { params: { path: { id: richiesta.id } } };

  async function rimanda(evento: FormEvent) {
    evento.preventDefault();
    const esito = await invio.invia(() => api.POST("/api/v1/richieste/{id}/rimando", { ...percorso, body: { nota: nota.trim() } }));
    if (!esito.ok || !esito.data) return;
    setNota("");
    aggiorna(esito.data);
  }

  async function finita() {
    const esito = await invio.invia(() => api.DELETE("/api/v1/richieste/{id}/rimando", percorso));
    if (esito.ok && esito.data) aggiorna(esito.data);
  }

  if (richiesta.notaRimando !== null) {
    return (
      <section className="pagina-modulo" aria-labelledby={`${idNota}-titolo`}>
        <h2 id={`${idNota}-titolo`}>{t("richieste.rimando.daCorreggere")}</h2>
        <p style={{ whiteSpace: "pre-line" }}>{richiesta.notaRimando}</p>
        {daSalvare && <p className="nota">{t("richieste.rimando.salvaPrima")}</p>}
        {invio.errore && <Avviso tipo="errore">{invio.errore}</Avviso>}
        <IonButton fill="outline" disabled={invio.inCorso || daSalvare} onClick={() => void finita()}>
          {t(amministratore ? "richieste.rimando.togli" : "richieste.rimando.finita")}
        </IonButton>
      </section>
    );
  }
  if (!amministratore) return null;

  return (
    <form className="pagina-modulo" onSubmit={rimanda} noValidate aria-label={t("richieste.rimando.titolo")}>
      <h2>{t("richieste.rimando.titolo")}</h2>
      <div className="campo-file">
        <label htmlFor={idNota}>{t("richieste.rimando.nota")}</label>
        <textarea id={idNota} rows={3} maxLength={1000} value={nota} onChange={(e) => setNota(e.target.value)} />
      </div>
      {invio.errore && <Avviso tipo="errore">{invio.errore}</Avviso>}
      <IonButton type="submit" fill="outline" disabled={invio.inCorso || !nota.trim()}>
        {t("richieste.rimando.invia")}
      </IonButton>
    </form>
  );
}
