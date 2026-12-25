import { IonButton } from "@ionic/react";
import { useCallback, useEffect, useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { Avviso } from "../../../componenti/Avviso";
import { api, type Schemi } from "../../../servizi/api";
import { useInvio } from "../../../servizi/useInvio";

type Pagella = Schemi["ContenutoRisposta"];

// Pagelle di un bambino (PRD cap. 13, AC-01): sempre riservate al padrino. Si aprono con un link firmato.
export function PagelleBambino({ codice }: { codice: string }) {
  const { t } = useTranslation();
  const lettura = useInvio();
  const caricamento = useInvio();
  const apertura = useInvio();
  const [pagelle, setPagelle] = useState<Pagella[]>([]);
  const [file, setFile] = useState<File | null>(null);
  const [messaggio, setMessaggio] = useState<string | null>(null);
  const idFile = useId();
  const { invia: leggi } = lettura;

  const carica = useCallback(async () => {
    const esito = await leggi(() => api.GET("/api/v1/bambini/{codice}/contenuti", { params: { path: { codice }, query: { tipo: "pagella" } } }));
    if (esito.ok && esito.data) setPagelle(esito.data.items ?? []);
  }, [codice, leggi]);

  useEffect(() => {
    void carica();
  }, [carica]);

  // Il link firmato dura 10 minuti: lo si chiede al momento dell'apertura.
  async function apri(id: string) {
    const esito = await apertura.invia(() => api.GET("/api/v1/media/{id}", { params: { path: { id } } }));
    if (esito.ok && esito.data) window.open(esito.data.url, "_blank", "noopener");
  }

  async function caricaPagella() {
    if (!file) return;
    setMessaggio(null);
    const corpo = new FormData();
    corpo.append("file", file);
    const esito = await caricamento.invia(() => api.POST("/api/v1/bambini/{codice}/pagelle", { params: { path: { codice } }, body: corpo as never }));
    if (esito.ok) {
      setFile(null);
      setMessaggio(t("famiglie.pagelle.caricata"));
      await carica();
    }
  }

  return (
    <section aria-labelledby={`pagelle-${codice}`}>
      <h3 id={`pagelle-${codice}`}>{t("famiglie.pagelle.titolo")}</h3>
      {lettura.errore && <Avviso tipo="errore">{lettura.errore}</Avviso>}
      {apertura.errore && <Avviso tipo="errore">{apertura.errore}</Avviso>}
      {messaggio && <Avviso tipo="successo">{messaggio}</Avviso>}
      {caricamento.errore && <Avviso tipo="errore">{caricamento.errore}</Avviso>}

      {pagelle.length === 0 ? (
        <p>{t("famiglie.pagelle.nessuna")}</p>
      ) : (
        <ul className="pagelle-bambino">
          {pagelle.map((p) => (
            <li key={p.id}>
              <span>{new Date(p.creatoIl).toLocaleDateString("it-IT", { dateStyle: "long" })}</span>{" "}
              <IonButton size="small" fill="outline" onClick={() => void apri(p.id)} disabled={apertura.inCorso}>
                {t("famiglie.pagelle.apri")}
              </IonButton>
            </li>
          ))}
        </ul>
      )}

      <div className="campo-file">
        <label htmlFor={idFile}>{t("famiglie.pagelle.file")}</label>
        <input id={idFile} type="file" accept="application/pdf,image/jpeg,image/png" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
      </div>
      <IonButton size="small" onClick={() => void caricaPagella()} disabled={!file || caricamento.inCorso}>
        {t("famiglie.pagelle.carica")}
      </IonButton>
    </section>
  );
}
