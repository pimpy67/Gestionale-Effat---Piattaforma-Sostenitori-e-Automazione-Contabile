import { IonButton } from "@ionic/react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { Avviso } from "../../componenti/Avviso";
import { Caricamento } from "../../componenti/Caricamento";
import { PaginaGestione } from "../../componenti/PaginaGestione";
import { inEuro } from "../../servizi/importi";
import { puoDonare } from "../../sessione/PaginaAmministratore";
import { ComeFunziona } from "../donazioni/ComeFunziona";
import { useSessione } from "../../sessione/ContestoSessione";
import { titoloRichiesta } from "./testi";
import { useSelezione, type VoceScelta } from "./useSelezione";

// Il carrello solidale e i preferiti (SOS-03, FR-SOS-02). Da qui si passa alla donazione (SOS-05).
export default function Carrello() {
  const { t } = useTranslation();
  const { stato } = useSessione();
  const { attiva, selezione, errore, inCorso, metti, togli, dimentica } = useSelezione();
  const dona = stato.fase === "autenticato" && puoDonare(stato.profilo);
  const ospite = stato.fase === "autenticato" && stato.profilo.tipo === "ospite";

  const titolo = (v: VoceScelta) => (v.richiesta ? titoloRichiesta(t, v.richiesta) : v.categoria.nome);
  const pulsante = (testo: string, v: VoceScelta, azione: () => void) => (
    <IonButton size="small" fill="clear" disabled={inCorso} aria-label={`${testo}: ${titolo(v)}`} onClick={azione}>
      {testo}
    </IonButton>
  );
  const descrizione = (v: VoceScelta) => (
    <>
      <div>
        {v.richiesta && v.disponibile ? <Link to={`/vetrina/${v.voce}`}>{titolo(v)}</Link> : <strong>{titolo(v)}</strong>}
        {v.richiesta && <span className="nota"> {v.categoria.nome}</span>}
      </div>
      {v.disponibile ? (
        v.importoCentesimi !== null && <strong className="importo">{inEuro(v.importoCentesimi)}</strong>
      ) : (
        <span>
          <span className={v.richiesta?.sostenuta ? "sostenuto" : "nota"}>{t(v.richiesta?.sostenuta ? "vetrina.sostenuto" : "carrello.nonDisponibile")}</span>{" "}
          {v.richiesta && <Link to={`/vetrina?categoria=${v.categoria.id}`}>{t("vetrina.simili")}</Link>}
        </span>
      )}
    </>
  );

  return (
    <PaginaGestione titolo={t("carrello.titolo")} indietro="/vetrina">
      <h1>{t("carrello.titolo")}</h1>
      {!attiva && <p>{t("carrello.nonPerVolontari")}</p>}
      {errore && <Avviso tipo="errore">{errore}</Avviso>}
      {attiva && !selezione && !errore && <Caricamento testo={t("comune.caricamento")} />}
      {selezione && (
        <>
          {selezione.carrello.voci.length === 0 ? (
            <p>
              {t("carrello.vuoto")} <Link to="/vetrina">{t("vetrina.apri")}</Link>
            </p>
          ) : (
            <>
              <ul className="righe-carrello" aria-label={t("carrello.titolo")}>
                {selezione.carrello.voci.map((v) => (
                  <li key={v.voce}>
                    {descrizione(v)}
                    {pulsante(t("carrello.togli"), v, () => void togli(v.voce))}
                  </li>
                ))}
              </ul>
              <p>
                <strong>{t("carrello.totale", { importo: inEuro(selezione.carrello.totaleCentesimi) })}</strong>
              </p>
              <p className="nota">{t("carrello.nonPrenota")}</p>
              {ospite ? <IonButton routerLink="/registrazione" color="secondary">{t("vetrina.registratiPerDonare")}</IonButton> : null}
              {dona && selezione.carrello.totaleCentesimi > 0 && <IonButton routerLink="/dona" color="secondary">{t("dona.titolo")}</IonButton>}
              {!ospite && !dona && <p className="nota">{t("carrello.nonDonatore")}</p>}
              <ComeFunziona />
            </>
          )}
          <h2>{t("carrello.preferiti")}</h2>
          {selezione.preferiti.length === 0 ? (
            <p className="nota">{t("carrello.nessunPreferito")}</p>
          ) : (
            <ul className="righe-carrello" aria-label={t("carrello.preferiti")}>
              {selezione.preferiti.map((v) => (
                <li key={v.voce}>
                  {descrizione(v)}
                  <span>
                    {v.disponibile && v.richiesta && pulsante(t("carrello.metti"), v, () => void metti(v.voce))}
                    {v.disponibile && !v.richiesta && <Link to="/vetrina">{t("carrello.scegliQuanti")}</Link>}
                    {pulsante(t("carrello.togli"), v, () => void dimentica(v.voce))}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </PaginaGestione>
  );
}
