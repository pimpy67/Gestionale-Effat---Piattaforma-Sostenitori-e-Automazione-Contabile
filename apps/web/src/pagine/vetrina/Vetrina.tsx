import { useIonViewWillEnter } from "@ionic/react";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useLocation } from "react-router-dom";
import { Avviso } from "../../componenti/Avviso";
import { Caricamento } from "../../componenti/Caricamento";
import { PaginaGestione } from "../../componenti/PaginaGestione";
import { Paginazione } from "../../componenti/Paginazione";
import { api, type Schemi } from "../../servizi/api";
import { inEuro } from "../../servizi/importi";
import { useInvio } from "../../servizi/useInvio";
import { useLinkFoto } from "../../servizi/useLinkFoto";
import { ElencoNotizie } from "./ElencoNotizie";
import { FotoVetrina } from "./FotoVetrina";
import { InvitoOspite } from "./InvitoOspite";
import { perChi, titoloRichiesta } from "./testi";
import { useSelezione } from "./useSelezione";
import { InEvidenza, VociFisse } from "./VociFisse";

const COSTI = [50, 100, 200, 500];
const CALENDARIO = "https://calendario.effataitalia.it";

// La vetrina delle richieste di sostegno, per ospiti e registrati (SOS-03, FR-SOS-02).
export default function Vetrina() {
  const { t } = useTranslation();
  const [categorie, setCategorie] = useState<Schemi["CategoriaRisposta"][]>([]);
  const [elenco, setElenco] = useState<Schemi["ElencoVetrinaRisposta"] | null>(null);
  const { pathname, search } = useLocation();
  const [filtri, setFiltri] = useState({ categoriaId: "", costoMax: "", page: 1 });
  const uso = useSelezione();
  const inCarrello = uso.selezione?.carrello.voci.length ?? 0;
  const { invia: leggi, errore } = useInvio();
  const { invia: leggiCategorie } = useInvio();
  const id = useId();
  const link = useLinkFoto(elenco?.items.flatMap((r) => r.fotoIds.slice(0, 1)) ?? []);

  // "Vedi richieste simili" porta qui con la categoria già scelta (AC-05). La pagina può essere già viva.
  const simili = pathname === "/vetrina" ? new URLSearchParams(search).get("categoria") : null;
  useEffect(() => {
    if (simili) setFiltri({ categoriaId: simili, costoMax: "", page: 1 });
  }, [simili]);

  const fisse = categorie.filter((c) => c.tipo === "voce_fissa" && c.inVetrina);
  const annuali = new Set(categorie.filter((c) => c.adozione).map((c) => c.id)); // l'adozione è un impegno annuale (FR-ADO-04)

  // Cambiando filtro in fretta, vale solo l'ultima risposta.
  const ultima = useRef(0);
  const carica = useCallback(async () => {
    const questa = ++ultima.current;
    const query = { categoriaId: filtri.categoriaId || undefined, costoMax: filtri.costoMax ? Number(filtri.costoMax) : undefined, page: filtri.page };
    const esito = await leggi(() => api.GET("/api/v1/richieste/vetrina", { params: { query } }));
    if (questa === ultima.current && esito.ok && esito.data) setElenco(esito.data);
  }, [leggi, filtri]);

  useEffect(() => {
    void carica();
  }, [carica]);

  useEffect(() => {
    void leggiCategorie(() => api.GET("/api/v1/categorie")).then((esito) => {
      if (esito.ok && esito.data) setCategorie(esito.data);
    });
  }, [leggiCategorie]);

  // Ionic tiene viva la pagina: tornando qui una richiesta può essere già sostenuta (AC-05).
  const giaVista = useRef(false);
  useIonViewWillEnter(() => {
    if (giaVista.current) void carica();
    giaVista.current = true;
  }, [carica]);

  return (
    <PaginaGestione titolo={t("vetrina.titolo")} indietro="/">
      <h1>{t("vetrina.titolo")}</h1>
      <p>{t("vetrina.spiegazione")}</p>
      <InvitoOspite />
      {uso.attiva && (
        <p className="nel-carrello">
          <Link to="/carrello">{t("carrello.collegamento", { count: inCarrello })}</Link>
        </p>
      )}
      {uso.errore && <Avviso tipo="errore">{uso.errore}</Avviso>}
      <InEvidenza categorie={fisse.filter((c) => c.inEvidenza)} uso={uso} />
      <div className="filtri-vetrina">
        <div className="campo-file">
          <label htmlFor={`${id}-tipo`}>{t("vetrina.tipo")}</label>
          <select id={`${id}-tipo`} value={filtri.categoriaId} onChange={(e) => setFiltri({ ...filtri, categoriaId: e.target.value, page: 1 })}>
            <option value="">{t("vetrina.tutti")}</option>
            {categorie.filter((c) => c.tipo === "richiesta_personale").map((c) => (
              <option key={c.id} value={c.id}>
                {c.nome}
              </option>
            ))}
          </select>
        </div>
        <div className="campo-file">
          <label htmlFor={`${id}-costo`}>{t("vetrina.costo")}</label>
          <select id={`${id}-costo`} value={filtri.costoMax} onChange={(e) => setFiltri({ ...filtri, costoMax: e.target.value, page: 1 })}>
            <option value="">{t("vetrina.qualsiasi")}</option>
            {COSTI.map((euro) => (
              <option key={euro} value={euro}>
                {t("vetrina.finoA", { euro })}
              </option>
            ))}
          </select>
        </div>
      </div>
      {errore && <Avviso tipo="errore">{errore}</Avviso>}
      {!elenco && !errore && <Caricamento testo={t("comune.caricamento")} />}
      {elenco && (
        <>
          <p role="status">{t("vetrina.trovate", { count: elenco.totalItems })}</p>
          <ul className="schede-vetrina schede-richieste" aria-label={t("vetrina.titolo")}>
            {elenco.items.map((r) => (
              <li key={r.codice}>
                <FotoVetrina url={link[r.fotoIds[0] ?? ""]} descrizione="" senzaFoto={r.fotoIds.length === 0} />
                <div className="etichetta">
                  <Link to={`/vetrina/${r.codice}`}>
                    <strong>{titoloRichiesta(t, r)}</strong>
                  </Link>
                  <span className="nota">{perChi(t, r)}</span>
                  <span className="tipo-aiuto">{r.categoria.nome}</span>
                  {r.sostenuta ? (
                    <span className="sostenuto">{t("vetrina.sostenuto")}</span>
                  ) : (
                    <>
                      <span className="costo">
                        <strong>{inEuro(r.costoCentesimi)}</strong>
                        {annuali.has(r.categoria.id) && ` ${t("vetrina.allAnno")}`}
                      </span>
                      {/* Tutta la scheda è già un link: questo è solo un invito a toccarla. */}
                      <span className="invito" aria-hidden="true">
                        {t("vetrina.scopri")} →
                      </span>
                    </>
                  )}
                </div>
              </li>
            ))}
          </ul>
          {elenco.totalItems > elenco.pageSize && <Paginazione pagina={elenco.page} dimensione={elenco.pageSize} totale={elenco.totalItems} vai={(page) => setFiltri({ ...filtri, page })} />}
        </>
      )}
      <VociFisse categorie={fisse.filter((c) => !c.inEvidenza)} uso={uso} />
      <ElencoNotizie />
      <section className="gruppo giorno" aria-labelledby={`${id}-giorno`}>
        <h2 id={`${id}-giorno`}>{t("vetrina.giorno.titolo")}</h2>
        <p>{t("vetrina.giorno.testo")}</p>
        <p>
          <a href={CALENDARIO} target="_blank" rel="noopener noreferrer">
            {t("vetrina.giorno.apri")}
          </a>
        </p>
      </section>
    </PaginaGestione>
  );
}
