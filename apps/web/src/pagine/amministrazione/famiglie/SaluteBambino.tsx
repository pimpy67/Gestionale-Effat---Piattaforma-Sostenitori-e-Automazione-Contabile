import { IonButton } from "@ionic/react";
import { useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { Avviso } from "../../../componenti/Avviso";
import { api, type Schemi } from "../../../servizi/api";
import { useInvio } from "../../../servizi/useInvio";

// Informazioni sulla salute (FR-RUO-02): si caricano solo premendo "Mostra", perché ogni lettura è registrata.
export function SaluteBambino({ codice }: { codice: string }) {
  const { t } = useTranslation();
  const { inCorso, errore, invia } = useInvio();
  const [dati, setDati] = useState<Schemi["DatiSanitariRisposta"] | null>(null); // null = sezione chiusa
  const [testo, setTesto] = useState("");
  const [daCancellare, setDaCancellare] = useState<string | null>(null);
  const idTesto = useId();

  async function mostra() {
    const esito = await invia(() => api.GET("/api/v1/bambini/{codice}/dati-sanitari", { params: { path: { codice } } }));
    if (esito.ok && esito.data) setDati(esito.data);
  }

  // Dopo una scrittura si aggiorna l'elenco sullo schermo: rileggerlo registrerebbe un accesso in più.
  async function aggiungi() {
    const esito = await invia(() => api.POST("/api/v1/bambini/{codice}/dati-sanitari", { params: { path: { codice } }, body: { testo: testo.trim() } }));
    const nota = esito.ok ? esito.data : undefined;
    if (!nota) return;
    setDati((prima) => prima && { ...prima, note: [nota, ...prima.note] });
    setTesto("");
  }

  async function cancella(notaId: string) {
    const esito = await invia(() => api.DELETE("/api/v1/bambini/{codice}/dati-sanitari/{notaId}", { params: { path: { codice, notaId } } }));
    if (!esito.ok) return;
    setDati((prima) => prima && { ...prima, note: prima.note.filter((n) => n.id !== notaId) });
    setDaCancellare(null);
  }

  function nascondi() {
    setDati(null);
    setTesto("");
    setDaCancellare(null);
  }

  return (
    <section aria-labelledby={`salute-${codice}`}>
      <h4 id={`salute-${codice}`}>{t("famiglie.salute.titolo")}</h4>
      <p className="nota">{t("famiglie.salute.nota")}</p>
      {errore && <Avviso tipo="errore">{errore}</Avviso>}
      {!dati ? (
        <IonButton size="small" fill="outline" onClick={() => void mostra()} disabled={inCorso}>
          {t("famiglie.salute.mostra")}
        </IonButton>
      ) : (
        <>
          {!dati.consenso && <Avviso tipo="attenzione">{t(dati.note.length ? "famiglie.salute.bloccate" : "famiglie.salute.senzaConsenso")}</Avviso>}
          {dati.consenso && dati.note.length === 0 && <p>{t("famiglie.salute.nessuna")}</p>}
          {dati.note.length > 0 && (
            <ul className="notizie-bambino">
              {dati.note.map((n) => (
                <li key={n.id}>
                  <p>{n.testo ?? t("famiglie.salute.testoBloccato")}</p>
                  <small>{new Date(n.creatoIl).toLocaleDateString("it-IT", { dateStyle: "long" })}</small>
                  {/* La cancellazione è definitiva: si chiede una conferma. */}
                  {daCancellare === n.id ? (
                    <>
                      <IonButton size="small" color="danger" disabled={inCorso} onClick={() => void cancella(n.id)}>
                        {t("famiglie.salute.confermaCancella")}
                      </IonButton>
                      <IonButton size="small" fill="clear" disabled={inCorso} onClick={() => setDaCancellare(null)}>
                        {t("comune.annulla")}
                      </IonButton>
                    </>
                  ) : (
                    <IonButton size="small" fill="clear" color="danger" onClick={() => setDaCancellare(n.id)}>
                      {t("famiglie.salute.cancella")}
                    </IonButton>
                  )}
                </li>
              ))}
            </ul>
          )}
          {dati.consenso && (
            <>
              <div className="campo-file">
                <label htmlFor={idTesto}>{t("famiglie.salute.testo")}</label>
                <textarea id={idTesto} rows={3} maxLength={2000} value={testo} onChange={(e) => setTesto(e.target.value)} />
              </div>
              <IonButton size="small" onClick={() => void aggiungi()} disabled={!testo.trim() || inCorso}>
                {t("famiglie.salute.salva")}
              </IonButton>
            </>
          )}
          <IonButton size="small" fill="clear" onClick={nascondi}>
            {t("famiglie.salute.nascondi")}
          </IonButton>
        </>
      )}
    </section>
  );
}
