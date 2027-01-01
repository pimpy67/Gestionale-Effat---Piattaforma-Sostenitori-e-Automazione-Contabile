import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useSearchParams } from "react-router-dom";
import { Avviso } from "../../componenti/Avviso";
import { Caricamento } from "../../componenti/Caricamento";
import { PaginaGestione } from "../../componenti/PaginaGestione";
import { api } from "../../servizi/api";
import { inEuro } from "../../servizi/importi";
import { useLettura } from "../../servizi/useLettura";
import { titoloRichiesta } from "../vetrina/testi";
import { useSelezione } from "../vetrina/useSelezione";
import { DatiFiscali, type ModuloFiscale } from "./DatiFiscali";
import { ScegliMetodo } from "./ScegliMetodo";
import { type Metodo, usePagamento } from "./usePagamento";

// Dal carrello al pagamento: dati, regola da accettare, carta (SOS-04) o bonifico (SOS-05).
export default function Dona() {
  const { t } = useTranslation();
  const annullato = useSearchParams()[0].get("pagamento") === "annullato"; // tornato indietro da Stripe
  const { selezione, errore } = useSelezione();
  const fiscali = useLettura(() => api.GET("/api/v1/me/dati-fiscali"), "dati");
  const pagamento = usePagamento();
  const chiave = useRef<string | null>(null); // la stessa conferma ripetuta non crea due impegni
  const modulo = useRef<ModuloFiscale>(null);
  const [salvando, setSalvando] = useState(false);
  const [datiDaCorreggere, setDatiDaCorreggere] = useState(false);
  const voci = selezione?.carrello.voci.filter((v) => v.disponibile) ?? [];

  async function paga(metodo: Metodo) {
    setSalvando(true);
    const salvati = await (modulo.current?.salvaSeServe() ?? true);
    setSalvando(false);
    setDatiDaCorreggere(!salvati);
    if (!salvati) return;
    chiave.current ??= crypto.randomUUID();
    const body = { voci: voci.map((v) => ({ voce: v.voce, ...(v.richiesta ? {} : { importoCentesimi: v.importoCentesimi ?? undefined }) })), metodo, regolaAccettata: true };
    const ok = await pagamento.paga(() => api.POST("/api/v1/checkout", { body, params: { header: { "idempotency-key": chiave.current! } } }), { replace: true });
    if (ok) chiave.current = null; // la pagina resta viva: la prossima donazione è un'altra
  }

  const problema = errore ?? fiscali.errore;
  return (
    <PaginaGestione titolo={t("dona.titolo")} indietro="/carrello">
      <h1>{t("dona.titolo")}</h1>
      {annullato && <Avviso tipo="attenzione">{t("pagamento.annullato")}</Avviso>}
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
          <DatiFiscali ref={modulo} dati={fiscali.dati} salvati={fiscali.setDati} />
          {!fiscali.dati.codiceFiscale && !fiscali.dati.aventeDiritto && <Avviso tipo="attenzione">{t("dona.senzaCodice")}</Avviso>}
          <h2>{t("dona.comePaghi")}</h2>
          <ScegliMetodo aperta inCorso={salvando || pagamento.inCorso} errore={datiDaCorreggere ? t("dona.dati.daCorreggere") : pagamento.errore} paga={(metodo) => void paga(metodo)} />
        </>
      )}
    </PaginaGestione>
  );
}
