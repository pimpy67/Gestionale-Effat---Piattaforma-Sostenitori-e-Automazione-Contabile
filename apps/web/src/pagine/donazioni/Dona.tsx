import { IonButton, IonCheckbox } from "@ionic/react";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate } from "react-router-dom";
import { Avviso } from "../../componenti/Avviso";
import { Caricamento } from "../../componenti/Caricamento";
import { PaginaGestione } from "../../componenti/PaginaGestione";
import { api } from "../../servizi/api";
import { inEuro } from "../../servizi/importi";
import { useInvio } from "../../servizi/useInvio";
import { useLettura } from "../../servizi/useLettura";
import { titoloRichiesta } from "../vetrina/testi";
import { useSelezione } from "../vetrina/useSelezione";
import { ComeFunziona } from "./ComeFunziona";
import { DatiFiscali } from "./DatiFiscali";

// Dal carrello al bonifico (SOS-05): dati, regola da accettare, conferma. La carta arriva con Stripe (SOS-04).
export default function Dona() {
  const { t } = useTranslation();
  const naviga = useNavigate();
  const { selezione, errore } = useSelezione();
  const fiscali = useLettura(() => api.GET("/api/v1/me/dati-fiscali"), "dati");
  const invio = useInvio();
  const [accettata, setAccettata] = useState(false);
  const chiave = useRef<string | null>(null); // la stessa conferma ripetuta non crea due impegni
  const voci = selezione?.carrello.voci.filter((v) => v.disponibile) ?? [];

  async function conferma() {
    chiave.current ??= crypto.randomUUID();
    const body = { voci: voci.map((v) => ({ voce: v.voce, ...(v.richiesta ? {} : { importoCentesimi: v.importoCentesimi ?? undefined }) })), metodo: "bonifico" as const, regolaAccettata: accettata };
    const esito = await invio.invia(() => api.POST("/api/v1/checkout", { body, params: { header: { "idempotency-key": chiave.current! } } }));
    if (!esito.ok || !esito.data) return;
    chiave.current = null; // la pagina resta viva: la prossima donazione è un'altra
    setAccettata(false);
    naviga(`/donazioni/${esito.data.id}`, { replace: true });
  }

  const problema = errore ?? fiscali.errore;
  return (
    <PaginaGestione titolo={t("dona.titolo")} indietro="/carrello">
      <h1>{t("dona.titolo")}</h1>
      {problema && <Avviso tipo="errore">{problema}</Avviso>}
      {(!selezione || !fiscali.dati) && !problema && <Caricamento testo={t("comune.caricamento")} />}
      {selezione && voci.length === 0 && (
        <p>
          {t("carrello.vuoto")} <Link to="/vetrina">{t("vetrina.apri")}</Link>
        </p>
      )}
      {selezione && voci.length > 0 && fiscali.dati && (
        <>
          <ul className="righe-carrello" aria-label={t("dona.scelto")}>
            {voci.map((v) => (
              <li key={v.voce}>
                <div>{v.richiesta ? titoloRichiesta(t, v.richiesta) : v.categoria.nome}</div>
                <span>{inEuro(v.importoCentesimi ?? 0)}</span>
              </li>
            ))}
          </ul>
          <p>
            <strong>{t("carrello.totale", { importo: inEuro(selezione.carrello.totaleCentesimi) })}</strong>
          </p>
          <DatiFiscali dati={fiscali.dati} salvati={fiscali.setDati} />
          {!fiscali.dati.codiceFiscale && !fiscali.dati.aventeDiritto && <Avviso tipo="attenzione">{t("dona.senzaCodice")}</Avviso>}
          <h2>{t("dona.bonifico")}</h2>
          <p>{t("dona.spiegaBonifico")}</p>
          <ComeFunziona aperto />
          <IonCheckbox className="casella-modulo" labelPlacement="end" justify="start" checked={accettata} onIonChange={(e) => setAccettata(e.detail.checked)}>
            {t("dona.accetto")}
          </IonCheckbox>
          {invio.errore && <Avviso tipo="errore">{invio.errore}</Avviso>}
          <IonButton disabled={!accettata || invio.inCorso} onClick={() => void conferma()}>
            {t("dona.conferma")}
          </IonButton>
        </>
      )}
    </PaginaGestione>
  );
}
