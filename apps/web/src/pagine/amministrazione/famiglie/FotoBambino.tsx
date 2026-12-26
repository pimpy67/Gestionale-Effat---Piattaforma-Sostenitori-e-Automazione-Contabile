import { IonButton } from "@ionic/react";
import { useCallback, useEffect, useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { Avviso } from "../../../componenti/Avviso";
import { api, type Schemi } from "../../../servizi/api";
import { useInvio } from "../../../servizi/useInvio";

type Contenuto = Schemi["ContenutoRisposta"];
type Visibilita = "pubblica" | "riservata";

interface FotoVista {
  id: string;
  url: string;
}

// I link alle foto scadono dopo 10 minuti (NFR-08): la pagina li rinnova un minuto prima.
const MARGINE_MS = 60_000;

// Foto di un bambino con codice BAM (FR-FOTO-01): elenco con link firmati e caricamento di una nuova foto.
export function FotoBambino({ codice }: { codice: string }) {
  const { t } = useTranslation();
  const lettura = useInvio();
  const caricamento = useInvio();
  const [foto, setFoto] = useState<FotoVista[]>([]);
  const [prossimoAggiornamento, setProssimoAggiornamento] = useState<number | null>(null);
  const [visibilita, setVisibilita] = useState<Visibilita>("riservata");
  const [file, setFile] = useState<File | null>(null);
  const [messaggio, setMessaggio] = useState<string | null>(null);
  const { invia: leggi } = lettura;
  const idFile = useId();
  const idVisibilita = useId();

  // Ogni foto ha il suo link: si chiede un link per foto, in parallelo.
  const carica = useCallback(async () => {
    const elenco = await leggi(() => api.GET("/api/v1/bambini/{codice}/contenuti", { params: { path: { codice } } }));
    if (!elenco.ok || !elenco.data) return;
    const link = await Promise.all(
      (elenco.data.items ?? []).map(async (contenuto: Contenuto) => {
        const risposta = await api.GET("/api/v1/media/{id}", { params: { path: { id: contenuto.id } } });
        if (!risposta.response.ok || !risposta.data) return null;
        return { id: contenuto.id, url: risposta.data.url, scadeAlle: Date.parse(risposta.data.scadeAlle) };
      }),
    );
    const validi = link.filter((l): l is { id: string; url: string; scadeAlle: number } => l !== null);
    setFoto(validi.map(({ id, url }) => ({ id, url })));
    setProssimoAggiornamento(validi.length ? Math.min(...validi.map((l) => l.scadeAlle)) : null);
  }, [codice, leggi]);

  useEffect(() => {
    void carica();
  }, [carica]);

  // Quando si avvicina la scadenza dei link, si ricaricano le foto.
  useEffect(() => {
    if (prossimoAggiornamento === null) return;
    const attesa = Math.max(0, prossimoAggiornamento - Date.now() - MARGINE_MS);
    const timer = setTimeout(() => void carica(), attesa);
    return () => clearTimeout(timer);
  }, [prossimoAggiornamento, carica]);

  async function caricaFoto() {
    if (!file) return;
    setMessaggio(null);
    // openapi-fetch invia un FormData così com'è: il file e la visibilità come testo.
    const corpo = new FormData();
    corpo.append("file", file);
    corpo.append("visibilita", visibilita);
    const esito = await caricamento.invia(() =>
      api.POST("/api/v1/bambini/{codice}/contenuti", { params: { path: { codice } }, body: corpo as never }),
    );
    if (esito.ok) {
      setFile(null);
      setVisibilita("riservata"); // ogni foto pubblica va scelta: la scelta non vale per la foto dopo
      setMessaggio(t("famiglie.foto.caricata"));
      await carica();
    }
  }

  return (
    <section aria-labelledby={`foto-${codice}`}>
      <h4 id={`foto-${codice}`}>{t("famiglie.foto.titolo")}</h4>
      {lettura.errore && <Avviso tipo="errore">{lettura.errore}</Avviso>}
      {messaggio && <Avviso tipo="successo">{messaggio}</Avviso>}
      {caricamento.errore && <Avviso tipo="errore">{caricamento.errore}</Avviso>}

      {foto.length === 0 ? (
        <p>{t("famiglie.foto.nessuna")}</p>
      ) : (
        <ul className="foto-bambino">
          {foto.map((f) => (
            <li key={f.id}>
              <img src={f.url} alt={t("famiglie.foto.alt")} width={160} />
            </li>
          ))}
        </ul>
      )}
      <p className="nota">{t("famiglie.foto.scadenza")}</p>

      <div>
        <h5>{t("famiglie.foto.caricaTitolo")}</h5>
        <div className="campo-file">
          <label htmlFor={idFile}>{t("famiglie.foto.file")}</label>
          <input id={idFile} type="file" accept="image/jpeg,image/png" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
        </div>
        <div className="campo-file">
          <label htmlFor={idVisibilita}>{t("famiglie.foto.visibilita")}</label>
          <select id={idVisibilita} value={visibilita} onChange={(e) => setVisibilita(e.target.value as Visibilita)}>
            <option value="riservata">{t("famiglie.foto.riservata")}</option>
            <option value="pubblica">{t("famiglie.foto.pubblica")}</option>
          </select>
        </div>
        <IonButton size="small" onClick={() => void caricaFoto()} disabled={!file || caricamento.inCorso}>
          {t("famiglie.foto.carica")}
        </IonButton>
      </div>
    </section>
  );
}
