import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { Avviso } from "../../../componenti/Avviso";
import { Caricamento } from "../../../componenti/Caricamento";
import { PaginaGestione } from "../../../componenti/PaginaGestione";
import { api } from "../../../servizi/api";
import { dataLeggibile } from "../../../servizi/date";
import { useLettura } from "../../../servizi/useLettura";
import { AREA_GESTIONE } from "../../../sessione/PaginaAmministratore";

// Le date da rispettare, in un solo punto (FR-REP-01).
export default function Scadenze() {
  const { t } = useTranslation();
  const { dati, errore } = useLettura(() => api.GET("/api/v1/scadenze"), "scadenze");
  return (
    <PaginaGestione titolo={t("scadenze.titolo")} indietro={AREA_GESTIONE}>
      <h1>{t("scadenze.titolo")}</h1>
      {errore && <Avviso tipo="errore">{errore}</Avviso>}
      {!dati && !errore && <Caricamento testo={t("comune.caricamento")} />}
      {dati && (
        <ul className="righe-carrello" aria-label={t("scadenze.titolo")}>
          {dati.scadenze.map(({ voce, numero, prima }) => (
            <li key={voce}>
              <div>
                {numero > 0 ? <Link to={`/amministrazione/vista-insieme/${voce}`}>{t(`scadenze.voci.${voce}`)}</Link> : <strong>{t(`scadenze.voci.${voce}`)}</strong>}
                <br />
                <span className="nota">{prima ? t(`scadenze.prima.${voce}`, { data: dataLeggibile(prima) }) : t("scadenze.niente")}</span>
                {voce === "adozioni_non_rinnovate" && numero > 0 && (
                  <>
                    <br />
                    <Link to="/amministrazione/adozioni?vista=nonRinnovate">{t("scadenze.chiudi")}</Link>
                  </>
                )}
              </div>
              <strong>{numero}</strong>
            </li>
          ))}
        </ul>
      )}
    </PaginaGestione>
  );
}
