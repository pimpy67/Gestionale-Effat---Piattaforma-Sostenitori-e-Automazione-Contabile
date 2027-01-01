import { IonButton } from "@ionic/react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useLocation, useParams } from "react-router-dom";
import { Avviso } from "../../componenti/Avviso";
import { Caricamento } from "../../componenti/Caricamento";
import { PaginaGestione } from "../../componenti/PaginaGestione";
import { api } from "../../servizi/api";
import { dataLeggibile } from "../../servizi/date";
import { inEuro } from "../../servizi/importi";
import { useLettura } from "../../servizi/useLettura";
import { useSessione } from "../../sessione/ContestoSessione";
import { AnnullaDonazione } from "./AnnullaDonazione";
import { Cartolina } from "./Cartolina";
import { FormQuietanza } from "./FormQuietanza";
import { Segnala } from "./Segnala";

// Una donazione (SOS-04, SOS-05, SOS-08): prima della quietanza i dati per il bonifico, poi a che punto è l'aiuto.
export default function SchedaDonazione() {
  const { t } = useTranslation();
  const { id = "" } = useParams();
  const { aggiornaProfilo } = useSessione();
  const { dati, setDati, errore } = useLettura(() => api.GET("/api/v1/me/donazioni/{id}", { params: { path: { id } } }), id);
  const daStripe = (useLocation().state as { grazie?: boolean } | null)?.grazie === true;
  const [ringrazia, setRingrazia] = useState(false);
  const [copiato, setCopiato] = useState<string | null>(null);

  async function copia(nome: string, testo: string) {
    try {
      await navigator.clipboard.writeText(testo);
      setCopiato(nome);
    } catch {
      setCopiato(null); // il testo resta selezionabile a mano
    }
  }
  const riga = (nome: string, testo: string) => (
    <div>
      <dt>{nome}</dt>
      <dd>
        <strong>{testo}</strong>{" "}
        <IonButton size="small" fill="clear" aria-label={t("donazioni.copia", { nome })} onClick={() => void copia(nome, testo)}>
          {t(copiato === nome ? "donazioni.copiato" : "donazioni.copiaBreve")}
        </IonButton>
      </dd>
    </div>
  );

  return (
    <PaginaGestione titolo={t("donazioni.scheda")} indietro="/donazioni">
      {errore && <Avviso tipo="errore">{errore}</Avviso>}
      {!dati && !errore && <Caricamento testo={t("comune.caricamento")} />}
      {dati && (
        <>
          <h1>{t("donazioni.di", { importo: inEuro(dati.importoCentesimi) })}</h1>
          <p>
            {t(`donazioni.stati.${dati.stato}`)} · {dataLeggibile(dati.data)}
          </p>
          {(ringrazia || daStripe) && <Avviso tipo="successo">{t("donazioni.grazie")}</Avviso>}
          {dati.crediti.filter((c) => c.stato === "attivo").map((c) => (
            <Avviso key={c.id} tipo="attenzione">
              {t("donazioni.conCredito", { categoria: c.categoria, importo: inEuro(c.importoCentesimi), data: dataLeggibile(c.scadeIl) })} <Link to="/crediti">{t("crediti.apri")}</Link>
            </Avviso>
          ))}
          {dati.motivoAnnullamento && <Avviso tipo="attenzione">{t("donazioni.annullata", { motivo: dati.motivoAnnullamento })}</Avviso>}
          <ul className="righe-carrello" aria-label={t("donazioni.destinazione")}>
            {dati.quote.map((q, i) => (
              <li key={i}>
                <div>
                  {q.nome}
                  {q.statoAiuto && <span className="nota"> {t(`sostegni.stati.${q.statoAiuto}`)}</span>}
                </div>
                <span>{inEuro(q.importoCentesimi)}</span>
              </li>
            ))}
          </ul>
          {dati.stato === "impegno" && (
            <>
              {dati.conto ? (
                <section aria-label={t("donazioni.bonifico")}>
                  <h2>{t("donazioni.bonifico")}</h2>
                  <dl className="dati-conto">
                    {riga(t("donazioni.intestatario"), dati.conto.intestatario)}
                    {riga(t("donazioni.iban"), dati.conto.iban)}
                    {riga(t("donazioni.importo"), inEuro(dati.importoCentesimi))}
                    {riga(t("donazioni.causale"), dati.causale ?? "")}
                  </dl>
                  <p>{t("donazioni.istantaneo")}</p>
                </section>
              ) : (
                <Avviso tipo="errore">{t("donazioni.senzaConto")}</Avviso>
              )}
              {dati.decadeIl && <p className="nota">{t("donazioni.entro", { data: dataLeggibile(dati.decadeIl) })}</p>}
              <FormQuietanza
                donazione={dati}
                caricata={(d) => {
                  setDati({ ...d, conto: dati.conto });
                  setRingrazia(true);
                  void aggiornaProfilo(); // con la prima donazione si diventa sostenitori
                }}
              />
              <AnnullaDonazione id={dati.id} annullata={(d) => setDati({ ...d, conto: dati.conto })} />
            </>
          )}
          {dati.stato !== "impegno" && (
            <>
              <Cartolina regali={dati.quote.flatMap((q) => q.cartolina ?? [])} />
              <p className="nota">{t("donazioni.nonFiscale")}</p>
              <Segnala donazioneId={dati.id} />
            </>
          )}
        </>
      )}
    </PaginaGestione>
  );
}
