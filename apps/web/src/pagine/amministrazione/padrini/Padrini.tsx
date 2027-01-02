import { IonButton } from "@ionic/react";
import { useId, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { Avviso } from "../../../componenti/Avviso";
import { CampoTesto } from "../../../componenti/CampoTesto";
import { Caricamento } from "../../../componenti/Caricamento";
import { PaginaGestione } from "../../../componenti/PaginaGestione";
import { Paginazione } from "../../../componenti/Paginazione";
import { api, type Schemi } from "../../../servizi/api";
import { useLettura } from "../../../servizi/useLettura";
import { FormAbbinamento } from "./FormAbbinamento";
import { FormPadrino } from "./FormPadrino";
import { AREA_GESTIONE } from "../../../sessione/PaginaAmministratore";

type Padrino = Schemi["PadrinoRisposta"];
type Vista = "daAbbinare" | "tutti" | "bambini";
const VISTE: readonly Vista[] = ["daAbbinare", "tutti", "bambini"];

// Chi sosteneva già un bambino prima del gestionale: si aggiunge a mano e si collega al suo bambino (AMM-09).
export default function Padrini() {
  const { t } = useTranslation();
  const idVista = useId();
  const [vista, setVista] = useState<Vista>("daAbbinare");
  const [testo, setTesto] = useState("");
  const [cercato, setCercato] = useState({ testo: "", page: 1 });
  const [nuovo, setNuovo] = useState(false);
  const [fatto, setFatto] = useState<string | null>(null);

  function cerca(evento: FormEvent) {
    evento.preventDefault();
    setCercato({ testo: testo.trim(), page: 1 });
  }
  const elenco = { ...cercato, vai: (page: number) => setCercato({ ...cercato, page }) };

  return (
    <PaginaGestione titolo={t("padrini.titolo")} indietro={AREA_GESTIONE}>
      <h1>{t("padrini.titolo")}</h1>
      <p>{t("padrini.spiega")}</p>
      {fatto && <Avviso tipo="successo">{fatto}</Avviso>}
      {nuovo ? (
        <FormPadrino
          annulla={() => setNuovo(false)}
          salvato={(p) => {
            setNuovo(false);
            setFatto(t("padrini.aggiunto", { nome: `${p.nome} ${p.cognome}` }));
            // Si vede subito, anche se ha già un bambino.
            setVista(p.bambini.length ? "tutti" : "daAbbinare");
            setTesto(p.cognome);
            setCercato({ testo: p.cognome, page: 1 });
          }}
        />
      ) : (
        <IonButton onClick={() => setNuovo(true)}>{t("padrini.aggiungi")}</IonButton>
      )}
      <div className="campo-file">
        <label htmlFor={idVista}>{t("adozioni.mostra")}</label>
        <select
          id={idVista}
          value={vista}
          onChange={(e) => {
            setVista(e.target.value as Vista);
            setTesto("");
            setCercato({ testo: "", page: 1 });
          }}
        >
          {VISTE.map((v) => (
            <option key={v} value={v}>
              {t(`padrini.viste.${v}`)}
            </option>
          ))}
        </select>
      </div>
      <form onSubmit={cerca} noValidate role="search">
        <CampoTesto etichetta={t(vista === "bambini" ? "padrini.cercaBambino" : "padrini.cerca")} valore={testo} cambia={setTesto} name="testo" maxlength={100} />
        <IonButton type="submit" fill="outline">
          {t("richieste.cerca")}
        </IonButton>
      </form>
      {vista === "bambini" ? <BambiniLiberi {...elenco} /> : <ElencoPadrini key={vista} tutti={vista === "tutti"} {...elenco} fatto={setFatto} />}
    </PaginaGestione>
  );
}

interface Elenco {
  testo: string;
  page: number;
  vai: (pagina: number) => void;
}

function ElencoPadrini({ tutti, testo, page, vai, fatto }: Elenco & { tutti: boolean; fatto: (messaggio: string | null) => void }) {
  const { t } = useTranslation();
  const [aperto, setAperto] = useState<{ id: string; azione: "abbina" | "modifica" } | null>(null);
  const query = { page, tutti, testo: testo || undefined };
  const { dati, errore, ricarica } = useLettura(() => api.GET("/api/v1/abbinamenti", { params: { query } }), JSON.stringify(query));

  function chiudi(messaggio: string) {
    setAperto(null);
    fatto(messaggio);
    void ricarica();
  }

  if (errore) return <Avviso tipo="errore">{errore}</Avviso>;
  if (!dati) return <Caricamento testo={t("comune.caricamento")} />;
  return (
    <>
      <p role="status">{t("padrini.trovati", { count: dati.totalItems })}</p>
      <ul className="righe-carrello" aria-label={t("padrini.titolo")}>
        {dati.items.map((p) => {
          const nome = `${p.nome} ${p.cognome}`;
          return (
            <li key={p.id}>
              <Riga padrino={p} />
              {aperto?.id !== p.id && (
                <div>
                  <IonButton size="small" fill="outline" aria-label={t("padrini.abbinaDi", { nome })} onClick={() => setAperto({ id: p.id, azione: "abbina" })}>
                    {t(p.bambini.length ? "padrini.abbinaAltro" : "padrini.abbina")}
                  </IonButton>
                  {!p.registrato && (
                    <IonButton size="small" fill="clear" aria-label={t("padrini.modificaDi", { nome })} onClick={() => setAperto({ id: p.id, azione: "modifica" })}>
                      {t("padrini.modifica")}
                    </IonButton>
                  )}
                </div>
              )}
              {aperto?.id === p.id && aperto.azione === "abbina" && <FormAbbinamento padrino={p} annulla={() => setAperto(null)} fatto={(bambino) => chiudi(t("padrini.abbinato", { nome, bambino }))} />}
              {aperto?.id === p.id && aperto.azione === "modifica" && <FormPadrino padrino={p} annulla={() => setAperto(null)} salvato={() => chiudi(t("padrini.salvato", { nome }))} />}
            </li>
          );
        })}
      </ul>
      {dati.totalItems > dati.pageSize && <Paginazione pagina={dati.page} dimensione={dati.pageSize} totale={dati.totalItems} vai={vai} />}
    </>
  );
}

function Riga({ padrino: p }: { padrino: Padrino }) {
  const { t } = useTranslation();
  return (
    <div>
      <strong>
        {p.nome} {p.cognome}
      </strong>{" "}
      <span className="nota">{[p.email ?? t("padrini.senzaEmail"), p.telefono, p.registrato && t("padrini.registrato")].filter(Boolean).join(" · ")}</span>
      {p.bambini.length > 0 && (
        <>
          <br />
          {t("padrini.sostiene", { bambini: p.bambini.map((b) => `${b.nome} (${b.codice})`).join(", ") })}
        </>
      )}
      {p.indizi && (
        <>
          <br />
          <span className="nota">{t("padrini.indizio", { testo: p.indizi })}</span>
        </>
      )}
    </div>
  );
}

function BambiniLiberi({ testo, page, vai }: Elenco) {
  const { t } = useTranslation();
  const query = { page, testo: testo || undefined };
  const { dati, errore } = useLettura(() => api.GET("/api/v1/abbinamenti/bambini", { params: { query } }), JSON.stringify(query));
  if (errore) return <Avviso tipo="errore">{errore}</Avviso>;
  if (!dati) return <Caricamento testo={t("comune.caricamento")} />;
  return (
    <>
      <p role="status">{t("padrini.bambiniTrovati", { count: dati.totalItems })}</p>
      <ul className="righe-carrello" aria-label={t("padrini.viste.bambini")}>
        {dati.items.map((b) => (
          <li key={b.codice}>
            <div>
              <Link to={`/amministrazione/bambini/${b.codice}`}>{[b.nome, b.cognome].filter(Boolean).join(" ")}</Link>
            </div>
            <span>{[b.codice, t("richieste.eta", { count: b.eta }), b.villaggio, b.inVetrina && t("padrini.inVetrina")].filter(Boolean).join(" · ")}</span>
          </li>
        ))}
      </ul>
      {dati.totalItems > dati.pageSize && <Paginazione pagina={dati.page} dimensione={dati.pageSize} totale={dati.totalItems} vai={vai} />}
    </>
  );
}
