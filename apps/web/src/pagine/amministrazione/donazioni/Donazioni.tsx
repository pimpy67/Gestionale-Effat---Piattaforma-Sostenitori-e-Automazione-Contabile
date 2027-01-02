import { IonButton } from "@ionic/react";
import { useEffect, useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { useSearchParams } from "react-router-dom";
import { Avviso } from "../../../componenti/Avviso";
import { Distintivo } from "../../../componenti/Distintivo";
import { CampoTesto } from "../../../componenti/CampoTesto";
import { Caricamento } from "../../../componenti/Caricamento";
import { FiltroPeriodo, type Periodo } from "../../../componenti/FiltroPeriodo";
import { PaginaGestione } from "../../../componenti/PaginaGestione";
import { Paginazione } from "../../../componenti/Paginazione";
import { api, type Schemi } from "../../../servizi/api";
import { dataLeggibile } from "../../../servizi/date";
import { inEuro } from "../../../servizi/importi";
import { useScarica } from "../../../servizi/scarica";
import { useInvio } from "../../../servizi/useInvio";
import { useLettura } from "../../../servizi/useLettura";
import { PagamentoRicevuto } from "./PagamentoRicevuto";
import { Segnalazioni } from "./Segnalazioni";
import { AREA_GESTIONE } from "../../../sessione/PaginaAmministratore";

const STATI = ["impegno", "dichiarata", "confermata", "annullata"] as const;
type Stato = (typeof STATI)[number];

// Le donazioni appena arrivano, senza aspettare l'estratto conto (NFR-18), con quietanza, conferma e annullamento (FR-DON-02).
export default function DonazioniAmministratore() {
  const { t } = useTranslation();
  const idStato = useId();
  const idCategoria = useId();
  const [categorie, setCategorie] = useState<Schemi["CategoriaRisposta"][]>([]);
  const [categoriaId, setCategoriaId] = useState("");
  const [parametri] = useSearchParams();
  const richiesto = STATI.find((s) => s === parametri.get("stato")) ?? "";
  const [stato, setStato] = useState<Stato | "">(richiesto);
  const [pagina, setPagina] = useState(1);
  const [periodo, setPeriodo] = useState<Periodo>({});
  const filtri = { ...periodo, stato: stato || undefined, categoriaId: categoriaId || undefined };
  const { dati, errore, ricarica } = useLettura(() => api.GET("/api/v1/donazioni", { params: { query: { ...filtri, page: pagina } } }), JSON.stringify([pagina, filtri]));
  const file = useScarica();
  const azione = useInvio();
  const [daAnnullare, setDaAnnullare] = useState<string | null>(null);
  const [daRegistrare, setDaRegistrare] = useState<string | null>(null);
  const [daConfermare, setDaConfermare] = useState<string | null>(null);
  const [motivo, setMotivo] = useState("");

  // Da "Oggi" si arriva già sulle donazioni da confermare. Ionic tiene viva la pagina: l'indirizzo può cambiare dopo.
  useEffect(() => {
    setStato(richiesto);
    setPagina(1);
  }, [richiesto]);

  // Anche i tipi nascosti: le donazioni già fatte restano. Se non si leggono, il filtro resta vuoto.
  useEffect(() => {
    void api.GET("/api/v1/categorie", { params: { query: { nascoste: true } } }).then(({ data }) => setCategorie(data?.filter((c) => c.tipo !== "solo_social") ?? []), () => undefined);
  }, []);

  async function apri(id: string) {
    const esito = await azione.invia(() => api.GET("/api/v1/donazioni/{id}/quietanza", { params: { path: { id } }, parseAs: "blob" }));
    if (esito.ok && esito.data instanceof Blob) window.open(URL.createObjectURL(esito.data), "_blank", "noopener");
  }

  async function annulla(id: string) {
    const esito = await azione.invia(() => api.POST("/api/v1/donazioni/{id}/annullamento", { params: { path: { id } }, body: { motivo } }));
    if (!esito.ok) return;
    setDaAnnullare(null);
    setMotivo("");
    await ricarica();
  }

  async function conferma(id: string) {
    const esito = await azione.invia(() => api.POST("/api/v1/donazioni/{id}/conferma", { params: { path: { id } } }));
    if (!esito.ok) return;
    setDaConfermare(null);
    await ricarica();
  }

  const problema = azione.errore ?? errore;
  return (
    <PaginaGestione titolo={t("gestioneDonazioni.titolo")} indietro={AREA_GESTIONE}>
      <h1>{t("gestioneDonazioni.titolo")}</h1>
      <Segnalazioni />
      <div className="campo-file">
        <label htmlFor={idStato}>{t("gestioneDonazioni.stato")}</label>
        <select
          id={idStato}
          value={stato}
          onChange={(e) => {
            setStato(e.target.value as Stato | "");
            setPagina(1);
          }}
        >
          <option value="">{t("gestioneDonazioni.tutte")}</option>
          {STATI.map((s) => (
            <option key={s} value={s}>
              {t(`donazioni.stati.${s}`)}
            </option>
          ))}
        </select>
      </div>
      <div className="campo-file">
        <label htmlFor={idCategoria}>{t("filtro.tipo")}</label>
        <select
          id={idCategoria}
          value={categoriaId}
          onChange={(e) => {
            setCategoriaId(e.target.value);
            setPagina(1);
          }}
        >
          <option value="">{t("filtro.tutte")}</option>
          {categorie.map((c) => (
            <option key={c.id} value={c.id}>
              {c.nome}
            </option>
          ))}
        </select>
      </div>
      <FiltroPeriodo etichetta={t("filtro.donazioni")} scegli={(p) => { setPeriodo(p); setPagina(1); }} file={file} scarica={() => void file.scarica("donazioni.csv", () => api.GET("/api/v1/donazioni/csv", { params: { query: filtri }, parseAs: "blob" }))} />
      {problema && <Avviso tipo="errore">{problema}</Avviso>}
      {!dati && !errore && <Caricamento testo={t("comune.caricamento")} />}
      {dati && (
        <>
          <p role="status">{t("gestioneDonazioni.trovate", { count: dati.totalItems })}</p>
          <ul className="righe-carrello" aria-label={t("gestioneDonazioni.titolo")}>
            {dati.items.map((d) => (
              <li key={d.id}>
                <div>
                  <strong>{d.sostenitore}</strong> <span className="nota">{d.email}</span>
                  <br />
                  {d.quote.map((q) => `${q.nome} (${inEuro(q.importoCentesimi)})`).join(", ")}
                  <br />
                  <span className="nota">{[dataLeggibile(d.data), ...d.crediti.map((c) => t("gestioneDonazioni.conCredito", { importo: inEuro(c.importoCentesimi) })), d.motivoAnnullamento].filter(Boolean).join(" · ")}</span> <Distintivo stato={d.stato}>{t(`donazioni.stati.${d.stato}`)}</Distintivo>
                </div>
                <strong>{inEuro(d.importoCentesimi)}</strong>
                {d.conQuietanza && (
                  <IonButton size="small" fill="clear" disabled={azione.inCorso} aria-label={t("gestioneDonazioni.apriQuietanzaDi", { nome: d.sostenitore })} onClick={() => void apri(d.id)}>
                    {t("gestioneDonazioni.apriQuietanza")}
                  </IonButton>
                )}
                {d.stato === "impegno" && daRegistrare !== d.id && (
                  <IonButton size="small" fill="clear" aria-label={t("gestioneDonazioni.ricevutoDi", { nome: d.sostenitore })} onClick={() => { setDaRegistrare(d.id); setDaAnnullare(null); }}>
                    {t("gestioneDonazioni.ricevuto")}
                  </IonButton>
                )}
                {d.stato === "dichiarata" && daConfermare !== d.id && (
                  <IonButton size="small" fill="outline" aria-label={t("gestioneDonazioni.confermaDi", { nome: d.sostenitore })} onClick={() => { setDaConfermare(d.id); setDaAnnullare(null); }}>
                    {t("gestioneDonazioni.conferma")}
                  </IonButton>
                )}
                {(d.stato === "impegno" || d.stato === "dichiarata") && daAnnullare !== d.id && (
                  <IonButton size="small" fill="clear" color="danger" aria-label={t("gestioneDonazioni.annullaDi", { nome: d.sostenitore })} onClick={() => { setDaAnnullare(d.id); setDaRegistrare(null); setDaConfermare(null); setMotivo(""); }}>
                    {t("gestioneDonazioni.annulla")}
                  </IonButton>
                )}
                {daRegistrare === d.id && <PagamentoRicevuto donazione={d} chiudi={() => setDaRegistrare(null)} registrato={() => { setDaRegistrare(null); void ricarica(); }} />}
                {daConfermare === d.id && (
                  <div className="pagina-modulo" role="group" aria-label={t("gestioneDonazioni.conferma")}>
                    <p>{t("gestioneDonazioni.spiegaConferma", { importo: inEuro(d.importoCentesimi) })}</p>
                    <IonButton size="small" disabled={azione.inCorso} onClick={() => void conferma(d.id)}>
                      {t("gestioneDonazioni.confermaArrivato")}
                    </IonButton>
                    <IonButton size="small" fill="clear" onClick={() => setDaConfermare(null)}>
                      {t("comune.annulla")}
                    </IonButton>
                  </div>
                )}
                {daAnnullare === d.id && (
                  <form className="pagina-modulo" aria-label={t("gestioneDonazioni.annulla")} noValidate onSubmit={(e) => { e.preventDefault(); void annulla(d.id); }}>
                    <p>{t("gestioneDonazioni.spiegaAnnulla")}</p>
                    <CampoTesto etichetta={t("gestioneDonazioni.motivo")} valore={motivo} cambia={setMotivo} name="motivo" maxlength={500} errore={azione.campi.motivo} />
                    <IonButton type="submit" size="small" color="danger" disabled={azione.inCorso || !motivo.trim()}>
                      {t("gestioneDonazioni.confermaAnnulla")}
                    </IonButton>
                    <IonButton size="small" fill="clear" onClick={() => setDaAnnullare(null)}>
                      {t("comune.annulla")}
                    </IonButton>
                  </form>
                )}
              </li>
            ))}
          </ul>
          {dati.totalItems > dati.pageSize && <Paginazione pagina={dati.page} dimensione={dati.pageSize} totale={dati.totalItems} vai={setPagina} />}
        </>
      )}
    </PaginaGestione>
  );
}
