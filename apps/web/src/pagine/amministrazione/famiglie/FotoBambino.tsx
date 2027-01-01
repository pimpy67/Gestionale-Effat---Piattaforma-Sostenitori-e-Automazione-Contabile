import { IonButton } from "@ionic/react";
import { useCallback, useEffect, useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { Avviso } from "../../../componenti/Avviso";
import { api, type Schemi } from "../../../servizi/api";
import { useInvio } from "../../../servizi/useInvio";
import { useLinkFoto } from "../../../servizi/useLinkFoto";
import { CampoData, DataCorreggibile } from "./DataContenuto";

type Visibilita = "pubblica" | "riservata";
type Foto = Schemi["ContenutoRisposta"];
type Di = { bambino: string } | { famiglia: string }; // codice BAM del bambino, oppure id della famiglia
const TUTTE = 100; // il massimo dell'API

const elenca = (di: Di, gestisci: boolean) =>
  "bambino" in di
    ? api.GET("/api/v1/bambini/{codice}/contenuti", { params: { path: { codice: di.bambino }, query: { pageSize: TUTTE, ...(gestisci && { gestione: true }) } } })
    : api.GET("/api/v1/famiglie/{id}/contenuti", { params: { path: { id: di.famiglia }, query: { pageSize: TUTTE } } });

// openapi-fetch invia un FormData così com'è: il file e la visibilità come testo.
const invia = (di: Di, corpo: FormData) =>
  "bambino" in di
    ? api.POST("/api/v1/bambini/{codice}/contenuti", { params: { path: { codice: di.bambino } }, body: corpo as never })
    : api.POST("/api/v1/famiglie/{id}/contenuti", { params: { path: { id: di.famiglia } }, body: corpo as never });

// Foto di un bambino con codice BAM. Con "gestisci" (solo l'amministratore) si nascondono e si eliminano.
export function FotoBambino({ codice, gestisci = false }: { codice: string; gestisci?: boolean }) {
  return <FotoScheda bambino={codice} gestisci={gestisci} />;
}

// Foto di una famiglia, per esempio la casa da costruire: la scheda è già solo dell'amministratore.
export function FotoFamiglia({ id }: { id: string }) {
  return <FotoScheda famiglia={id} gestisci />;
}

// Elenco con link firmati e caricamento di una nuova foto (FR-FOTO-01).
function FotoScheda({ bambino, famiglia, gestisci }: { bambino?: string; famiglia?: string; gestisci: boolean }) {
  const { t } = useTranslation();
  const lettura = useInvio();
  const caricamento = useInvio();
  const gestione = useInvio();
  const [contenuti, setContenuti] = useState<Foto[]>([]);
  const link = useLinkFoto(contenuti.filter((c) => c.conConsenso !== false).map((c) => c.id));
  const foto = gestisci ? contenuti : contenuti.filter((c) => link[c.id]);
  const [visibilita, setVisibilita] = useState<Visibilita>("riservata");
  const [file, setFile] = useState<File | null>(null);
  const [data, setData] = useState("");
  const [inviate, setInviate] = useState(0); // dopo ogni invio il campo riparte vuoto, senza il nome del file di prima
  const [daEliminare, setDaEliminare] = useState<string | null>(null);
  const [messaggio, setMessaggio] = useState<string | null>(null);
  const { invia: leggi } = lettura;
  const idFile = useId();
  const idVisibilita = useId();
  const idTitolo = useId();
  const chi = bambino === undefined ? "famiglia" : "bambino";
  // Nella scheda del bambino la sezione sta sotto il suo nome, in quella della famiglia da sola.
  const Titolo = chi === "bambino" ? "h4" : "h2";
  const Sottotitolo = chi === "bambino" ? "h5" : "h3";

  const carica = useCallback(async () => {
    const elenco = await leggi(() => elenca(bambino === undefined ? { famiglia: famiglia! } : { bambino }, gestisci));
    if (elenco.ok && elenco.data) setContenuti(elenco.data.items ?? []);
  }, [bambino, famiglia, gestisci, leggi]);

  useEffect(() => {
    void carica();
  }, [carica]);

  async function caricaFoto() {
    if (!file) return;
    setMessaggio(null);
    const corpo = new FormData();
    corpo.append("file", file);
    corpo.append("visibilita", visibilita);
    if (data) corpo.append("data", data);
    const esito = await caricamento.invia(() => invia(bambino === undefined ? { famiglia: famiglia! } : { bambino }, corpo));
    if (esito.ok) {
      setFile(null);
      setInviate((n) => n + 1); // la data resta: le foto di un gruppo sono quasi sempre dello stesso giorno
      setVisibilita("riservata"); // ogni foto pubblica va scelta: la scelta non vale per la foto dopo
      setMessaggio(t("famiglie.foto.caricata"));
      await carica();
    }
  }

  async function togli(id: string, azione: "nascondi" | "mostra" | "elimina") {
    setMessaggio(null);
    const params = { path: { id } };
    const esito = await gestione.invia(() => (azione === "elimina" ? api.DELETE("/api/v1/media/{id}", { params }) : api.PATCH("/api/v1/media/{id}", { params, body: { nascosto: azione === "nascondi" } })));
    setDaEliminare(null);
    if (!esito.ok) return;
    setMessaggio(t(`famiglie.foto.fatto.${azione}`));
    await carica();
  }

  return (
    <section aria-labelledby={idTitolo}>
      <Titolo id={idTitolo}>{t(`famiglie.foto.titoli.${chi}`)}</Titolo>
      {lettura.errore && <Avviso tipo="errore">{lettura.errore}</Avviso>}
      {messaggio && <Avviso tipo="successo">{messaggio}</Avviso>}
      {caricamento.errore && <Avviso tipo="errore">{caricamento.errore}</Avviso>}
      {gestione.errore && <Avviso tipo="errore">{gestione.errore}</Avviso>}

      {foto.length === 0 ? (
        <p>{t(`famiglie.foto.nessuna.${chi}`)}</p>
      ) : (
        <ul className="griglia-foto">
          {foto.map((f, i) => {
            const nome = t("richieste.foto.nome", { numero: i + 1 });
            const pulsante = (testo: string, azione: () => void, colore?: "danger") => (
              <IonButton size="small" fill="clear" color={colore} disabled={gestione.inCorso} aria-label={`${testo}: ${nome}`} onClick={azione}>
                {testo}
              </IonButton>
            );
            return (
              <li key={f.id}>
                {link[f.id] ? <img src={link[f.id]} alt={t(`famiglie.foto.alt.${chi}`)} width={160} /> : f.conConsenso === false && <p>{t("famiglie.foto.senzaConsenso")}</p>}
                {f.testo && <p className="nota">{f.testo}</p>}
                {gestisci && (
                  <>
                    <p className="nota">{[nome, t(`famiglie.foto.livelli.${f.visibilita}`), f.prova && t("famiglie.foto.prova"), f.nascosto && t("famiglie.foto.nascosta")].filter(Boolean).join(" · ")}</p>
                    <DataCorreggibile contenuto={f} di={nome} fatto={carica} />
                    {daEliminare === f.id ? (
                      <div>
                        <p>{t(f.prova ? "famiglie.foto.eliminaProva" : "famiglie.foto.eliminaSpiega")}</p>
                        {pulsante(t("interventi.eliminaDavvero"), () => void togli(f.id, "elimina"), "danger")}
                        {pulsante(t("comune.annulla"), () => setDaEliminare(null))}
                      </div>
                    ) : (
                      <div>
                        {pulsante(t(f.nascosto ? "interventi.mostra" : "interventi.nascondi"), () => void togli(f.id, f.nascosto ? "mostra" : "nascondi"))}
                        {pulsante(t("interventi.elimina"), () => setDaEliminare(f.id), "danger")}
                      </div>
                    )}
                  </>
                )}
              </li>
            );
          })}
        </ul>
      )}
      <p className="nota">{t("famiglie.foto.scadenza")}</p>

      <div>
        <Sottotitolo>{t("famiglie.foto.caricaTitolo")}</Sottotitolo>
        <div className="campo-file">
          <label htmlFor={idFile}>{t("famiglie.foto.file")}</label>
          <input key={inviate} id={idFile} type="file" accept="image/jpeg,image/png" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
        </div>
        <div className="campo-file">
          <label htmlFor={idVisibilita}>{t("famiglie.foto.visibilita")}</label>
          <select id={idVisibilita} value={visibilita} onChange={(e) => setVisibilita(e.target.value as Visibilita)}>
            <option value="riservata">{t("famiglie.foto.riservata")}</option>
            <option value="pubblica">{t("famiglie.foto.pubblica")}</option>
          </select>
        </div>
        <CampoData valore={data} cambia={setData} />
        <IonButton size="small" onClick={() => void caricaFoto()} disabled={!file || caricamento.inCorso}>
          {t("famiglie.foto.carica")}
        </IonButton>
      </div>
    </section>
  );
}
