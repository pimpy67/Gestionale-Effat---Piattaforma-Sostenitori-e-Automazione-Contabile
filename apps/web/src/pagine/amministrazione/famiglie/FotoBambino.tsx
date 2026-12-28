import { IonButton } from "@ionic/react";
import { useCallback, useEffect, useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { Avviso } from "../../../componenti/Avviso";
import { api } from "../../../servizi/api";
import { useInvio } from "../../../servizi/useInvio";
import { useLinkFoto } from "../../../servizi/useLinkFoto";

type Visibilita = "pubblica" | "riservata";

// Foto di un bambino con codice BAM (FR-FOTO-01): elenco con link firmati e caricamento di una nuova foto.
export function FotoBambino({ codice }: { codice: string }) {
  const { t } = useTranslation();
  const lettura = useInvio();
  const caricamento = useInvio();
  const [contenuti, setContenuti] = useState<{ id: string; testo: string | null }[]>([]);
  const link = useLinkFoto(contenuti.map((c) => c.id));
  const foto = contenuti.filter((c) => link[c.id]);
  const [visibilita, setVisibilita] = useState<Visibilita>("riservata");
  const [file, setFile] = useState<File | null>(null);
  const [messaggio, setMessaggio] = useState<string | null>(null);
  const { invia: leggi } = lettura;
  const idFile = useId();
  const idVisibilita = useId();

  const carica = useCallback(async () => {
    const elenco = await leggi(() => api.GET("/api/v1/bambini/{codice}/contenuti", { params: { path: { codice } } }));
    if (elenco.ok && elenco.data) setContenuti(elenco.data.items ?? []);
  }, [codice, leggi]);

  useEffect(() => {
    void carica();
  }, [carica]);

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
          {foto.map(({ id, testo }) => (
            <li key={id}>
              <img src={link[id]} alt={t("famiglie.foto.alt")} width={160} />
              {testo && <p className="nota">{testo}</p>}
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
