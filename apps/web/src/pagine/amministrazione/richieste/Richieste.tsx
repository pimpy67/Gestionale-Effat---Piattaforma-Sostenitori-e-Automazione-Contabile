import { IonButton, useIonViewWillEnter } from "@ionic/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate } from "react-router-dom";
import { Avviso } from "../../../componenti/Avviso";
import { Caricamento } from "../../../componenti/Caricamento";
import { PaginaGestione } from "../../../componenti/PaginaGestione";
import { Paginazione } from "../../../componenti/Paginazione";
import { api, type Schemi } from "../../../servizi/api";
import { inEuro } from "../../../servizi/importi";
import { useInvio } from "../../../servizi/useInvio";
import { FormRichiesta, type DatiRichiesta } from "./FormRichiesta";
import type { Beneficiario } from "./SceltaBeneficiario";

const ELENCO = "/amministrazione/richieste";

// Elenco delle richieste di sostegno, bozze comprese (AMM-01).
export default function Richieste() {
  const { t } = useTranslation();
  const [elenco, setElenco] = useState<Schemi["ElencoRichiesteRisposta"] | null>(null);
  const [pagina, setPagina] = useState(1);
  const [nuova, setNuova] = useState(false);
  const naviga = useNavigate();
  const { invia: leggi, errore } = useInvio();
  const creazione = useInvio();

  const carica = useCallback(async () => {
    const esito = await leggi(() => api.GET("/api/v1/richieste", { params: { query: { page: pagina } } }));
    if (esito.ok && esito.data) setElenco(esito.data);
  }, [leggi, pagina]);

  useEffect(() => {
    void carica();
  }, [carica]);

  // Ionic tiene viva la pagina: tornando dalla scheda di una richiesta l'elenco va riletto.
  const giaVista = useRef(false);
  useIonViewWillEnter(() => {
    if (giaVista.current) void carica();
    giaVista.current = true;
  }, [carica]);

  async function crea(dati: DatiRichiesta, beneficiario: Beneficiario | null) {
    if (!beneficiario) return;
    const chi = beneficiario.tipo === "bambino" ? { bambinoId: beneficiario.id } : { famigliaId: beneficiario.id };
    const esito = await creazione.invia(() => api.POST("/api/v1/richieste", { body: { ...dati, ...chi } }));
    if (!esito.ok || !esito.data) return;
    setNuova(false); // la pagina resta viva: tornando indietro il modulo è chiuso e vuoto
    naviga(`${ELENCO}/${esito.data.id}`);
  }

  return (
    <PaginaGestione titolo={t("richieste.titolo")} indietro="/area-riservata">
      <h1>{t("richieste.titolo")}</h1>
      <IonButton onClick={() => setNuova((aperta) => !aperta)} aria-expanded={nuova}>
        {t("richieste.nuova")}
      </IonButton>
      {nuova && <FormRichiesta titolo={t("richieste.nuova")} invio={creazione} testoSalva={t("richieste.salvaBozza")} salva={(dati, chi) => void crea(dati, chi)} />}
      {errore && <Avviso tipo="errore">{errore}</Avviso>}
      {!elenco && !errore && <Caricamento testo={t("comune.caricamento")} />}
      {elenco && (
        <>
          <p role="status">{t("richieste.trovate", { count: elenco.totalItems })}</p>
          {elenco.items.length > 0 && (
            <table className="tabella">
              <thead>
                <tr>
                  <th scope="col">{t("richieste.nomeTitolo")}</th>
                  <th scope="col">{t("richieste.per")}</th>
                  <th scope="col">{t("richieste.categoria")}</th>
                  <th scope="col">{t("richieste.costo")}</th>
                  <th scope="col">{t("richieste.stato")}</th>
                </tr>
              </thead>
              <tbody>
                {elenco.items.map((r) => (
                  <tr key={r.id}>
                    <td>
                      <Link to={`${ELENCO}/${r.id}`}>{r.titolo}</Link>
                    </td>
                    <td>{r.beneficiario.nome ?? `${t("richieste.tipi.famiglia")} ${r.beneficiario.codice}`}</td>
                    <td>{r.categoria.nome}</td>
                    <td>{inEuro(r.costoCentesimi)}</td>
                    <td>{[t(`richieste.stati.${r.stato}`), r.notaRimando !== null && t("richieste.rimando.daCorreggere"), r.codice].filter(Boolean).join(" · ")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {elenco.totalItems > elenco.pageSize && <Paginazione pagina={elenco.page} dimensione={elenco.pageSize} totale={elenco.totalItems} vai={setPagina} />}
        </>
      )}
    </PaginaGestione>
  );
}
