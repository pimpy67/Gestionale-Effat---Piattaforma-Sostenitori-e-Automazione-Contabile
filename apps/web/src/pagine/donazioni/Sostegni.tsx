import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { Avviso } from "../../componenti/Avviso";
import { Distintivo } from "../../componenti/Distintivo";
import { Caricamento } from "../../componenti/Caricamento";
import { api } from "../../servizi/api";
import { dataLeggibile, oggi } from "../../servizi/date";
import { inEuro } from "../../servizi/importi";
import { useLettura } from "../../servizi/useLettura";
import { FasciaAdozione } from "./FasciaAdozione";

// Ciò che ho sostenuto, nell'area riservata (SOS-07), con il totale dell'anno (SOS-08 AC-07).
// "conNomi" dà alla copertina i nomi dei bambini che sostengo adesso.
export function Sostegni({ conNomi }: { conNomi?: (nomi: string[]) => void }) {
  const { t } = useTranslation();
  const { dati, errore } = useLettura(() => api.GET("/api/v1/me/sostegni"), "sostegni");
  const totali = useLettura(() => api.GET("/api/v1/me/riepiloghi"), "totali");
  const crediti = useLettura(() => api.GET("/api/v1/me/crediti"), "crediti");
  const anno = Number(oggi().slice(0, 4));
  const totale = totali.dati?.find((r) => r.anno === anno)?.totaleCentesimi ?? 0;
  const attivi = crediti.dati?.filter((c) => c.stato === "attivo").length ?? 0;

  useEffect(() => {
    if (dati) conNomi?.(dati.adozioni.filter((a) => a.stato === "attiva").map((a) => a.nomeBambino));
  }, [dati, conNomi]);

  return (
    <section aria-label={t("sostegni.titolo")}>
      {errore && <Avviso tipo="errore">{errore}</Avviso>}
      {!dati && !errore && <Caricamento testo={t("comune.caricamento")} />}
      {attivi > 0 && (
        <Avviso tipo="attenzione">
          {t("crediti.daUsare", { count: attivi })} <Link to="/crediti">{t("crediti.apri")}</Link>
        </Avviso>
      )}
      {dati?.bambinoDaTrovare && <Avviso tipo="attenzione">{t("sostegni.bambinoDaTrovare")}</Avviso>}
      {dati && !dati.bambinoDaTrovare && dati.adozioni.length + dati.interventi.length + dati.inAttesa.length === 0 && <p>{t("sostegni.nessuno")}</p>}
      {dati && dati.adozioni.length > 0 && (
        <>
          <h2>{t("sostegni.adozioni")}</h2>
          <ul className="fasce" aria-label={t("sostegni.adozioni")}>
            {dati.adozioni.map((a) => (
              <FasciaAdozione key={a.id} adozione={a} />
            ))}
          </ul>
        </>
      )}
      {dati && dati.interventi.length + dati.inAttesa.length > 0 && (
        <>
          <h2>{t("sostegni.interventi")}</h2>
          <ul className="righe-carrello" aria-label={t("sostegni.interventi")}>
            {dati.inAttesa.map((q) => (
              <li key={q.id}>
                <div>
                  <strong>{q.categoria}</strong> <span className="nota">{[inEuro(q.importoCentesimi), dataLeggibile(q.dal)].join(" · ")}</span>
                </div>
                <Distintivo stato="in_attesa_di_consegna">{t("sostegni.stati.in_attesa_di_consegna")}</Distintivo>
              </li>
            ))}
            {dati.interventi.map((i) => (
              <li key={i.id}>
                <div>
                  <Link to={`/sostegni/aiuti/${i.id}`}>{i.titolo ?? i.categoria}</Link> <span className="nota">{[i.titolo && i.categoria, i.nomeBambino, dataLeggibile(i.dal)].filter(Boolean).join(" · ")}</span>
                </div>
                <Distintivo stato={i.stato}>{t(`sostegni.stati.${i.stato}`)}</Distintivo>
              </li>
            ))}
          </ul>
        </>
      )}
      <p className="totale-anno">
        {totali.dati && <span>{t("donazioni.totaleAnno", { anno, importo: inEuro(totale) })}</span>}
        <Link to="/donazioni">{t("donazioni.titolo")}</Link>
      </p>
    </section>
  );
}
