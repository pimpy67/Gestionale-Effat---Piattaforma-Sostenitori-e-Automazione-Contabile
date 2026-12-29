import { IonButton } from "@ionic/react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { Avviso } from "../../../componenti/Avviso";
import { Caricamento } from "../../../componenti/Caricamento";
import { PaginaGestione } from "../../../componenti/PaginaGestione";
import { Paginazione } from "../../../componenti/Paginazione";
import { api, type Schemi } from "../../../servizi/api";
import { dataLeggibile } from "../../../servizi/date";
import { inEuro } from "../../../servizi/importi";
import { useInvio } from "../../../servizi/useInvio";
import { useLettura } from "../../../servizi/useLettura";

type Riga = Schemi["RigaVoceRisposta"];
export const SCHEDE = { persona: "persone", bambino: "bambini", famiglia: "famiglie", intervento: "interventi", richiesta: "richieste" } as const;
const CON_PERIODO = ["donazioni_confermate", "donazioni_dichiarate", "cassa_sostegno", "invii_rifiutati"];

// L'elenco che sta dietro a un numero della vista d'insieme, da aprire o da scaricare (AMM-07 AC-05).
export default function ElencoVoce() {
  const { t } = useTranslation();
  const { voce = "" } = useParams();
  const [parametri] = useSearchParams();
  const [pagina, setPagina] = useState(1);
  const filtri = { dal: parametri.get("dal") ?? undefined, al: parametri.get("al") ?? undefined, categoriaId: parametri.get("categoriaId") ?? undefined };
  const path = { voce: voce as "ospiti" };
  const { dati, errore } = useLettura(() => api.GET("/api/v1/vista-insieme/{voce}", { params: { path, query: { ...filtri, page: pagina } } }), `${voce}/${pagina}/${parametri}`);
  const file = useInvio();

  async function scarica() {
    const esito = await file.invia(() => api.GET("/api/v1/vista-insieme/{voce}/csv", { params: { path, query: filtri }, parseAs: "blob" }));
    if (!esito.ok || !(esito.data instanceof Blob)) return;
    const url = URL.createObjectURL(esito.data);
    const link = Object.assign(document.createElement("a"), { href: url, download: `${voce}.csv` });
    link.click();
    URL.revokeObjectURL(url);
  }

  const titolo = t(`vista.voci.${voce}`, { defaultValue: t("vista.titolo") });
  const problema = file.errore ?? errore;
  const categoria = parametri.get("categoria");
  return (
    <PaginaGestione titolo={titolo} indietro="/amministrazione/vista-insieme">
      <h1>{titolo}</h1>
      {categoria && <p>{t("vista.elenco.categoria", { nome: categoria })}</p>}
      {CON_PERIODO.includes(voce) && filtri.dal && filtri.al && <p className="nota">{t("vista.elenco.periodo", { dal: dataLeggibile(filtri.dal), al: dataLeggibile(filtri.al) })}</p>}
      {problema && <Avviso tipo="errore">{problema}</Avviso>}
      {!dati && !errore && <Caricamento testo={t("comune.caricamento")} />}
      {dati?.totalItems === 0 && <p>{t("vista.elenco.vuoto")}</p>}
      {dati && dati.totalItems > 0 && (
        <>
          <p role="status">{t("vista.elenco.trovati", { count: dati.totalItems })}</p>
          <IonButton size="small" fill="outline" disabled={file.inCorso} onClick={() => void scarica()}>
            {t("vista.elenco.scarica")}
          </IonButton>
          <ul className="righe-carrello" aria-label={titolo}>
            {dati.items.map((r, i) => (
              <li key={`${r.id}-${i}`}>
                <div>
                  <Titolo riga={r} />
                  <br />
                  <span className="nota">{[r.dettaglio, r.data && dataLeggibile(r.data)].filter(Boolean).join(" · ")}</span>
                </div>
                {r.importoCentesimi !== null && <strong>{inEuro(r.importoCentesimi)}</strong>}
              </li>
            ))}
          </ul>
          {dati.totalItems > dati.pageSize && <Paginazione pagina={dati.page} dimensione={dati.pageSize} totale={dati.totalItems} vai={setPagina} />}
        </>
      )}
    </PaginaGestione>
  );
}

function Titolo({ riga: { tipo, id, titolo } }: { riga: Riga }) {
  if (!tipo || !id) return <strong>{titolo}</strong>;
  return <Link to={`/amministrazione/${SCHEDE[tipo]}/${id}`}>{titolo}</Link>;
}
