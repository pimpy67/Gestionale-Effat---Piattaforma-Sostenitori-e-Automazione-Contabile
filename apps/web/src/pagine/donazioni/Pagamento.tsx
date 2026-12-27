import { IonButton } from "@ionic/react";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Avviso } from "../../componenti/Avviso";
import { Caricamento } from "../../componenti/Caricamento";
import { PaginaGestione } from "../../componenti/PaginaGestione";
import { api } from "../../servizi/api";
import { useLettura } from "../../servizi/useLettura";
import { useSessione } from "../../sessione/ContestoSessione";

// Il ritorno dalla pagina di Stripe (SOS-04): se il pagamento è riuscito porta alla donazione.
export default function Pagamento() {
  const { t } = useTranslation();
  const naviga = useNavigate();
  const { aggiornaProfilo } = useSessione();
  const sessione = useSearchParams()[0].get("sessione") ?? "";
  const { dati, errore, ricarica } = useLettura(() => api.POST("/api/v1/me/pagamenti/{sessione}/verifica", { params: { path: { sessione } } }), sessione);
  const donazione = dati?.donazioneId;

  useEffect(() => {
    if (!donazione) return;
    void aggiornaProfilo(); // con la prima donazione si diventa sostenitori
    naviga(`/donazioni/${donazione}`, { replace: true, state: { grazie: true } });
  }, [donazione]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <PaginaGestione titolo={t("pagamento.titolo")} indietro="/carrello">
      <h1>{t("pagamento.titolo")}</h1>
      {errore && <Avviso tipo="errore">{errore}</Avviso>}
      {!errore && (!dati || donazione) && <Caricamento testo={t("pagamento.controllo")} />}
      {dati && !donazione && <Avviso tipo="attenzione">{t("pagamento.nonRiuscito")}</Avviso>}
      {(errore || (dati && !donazione)) && (
        <>
          <IonButton onClick={() => void ricarica()}>{t("pagamento.ricontrolla")}</IonButton>
          <p>
            <Link to="/donazioni">{t("donazioni.titolo")}</Link>
          </p>
        </>
      )}
    </PaginaGestione>
  );
}
