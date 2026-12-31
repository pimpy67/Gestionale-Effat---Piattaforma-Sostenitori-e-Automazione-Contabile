import { IonButton } from "@ionic/react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { Avviso } from "../../componenti/Avviso";
import { Distintivo } from "../../componenti/Distintivo";
import { Caricamento } from "../../componenti/Caricamento";
import { api, type Schemi } from "../../servizi/api";
import { dataLeggibile, giornoEMese, oggi } from "../../servizi/date";
import { inEuro } from "../../servizi/importi";
import { useLettura } from "../../servizi/useLettura";
import { ScegliMetodo } from "./ScegliMetodo";
import { usePagamento } from "./usePagamento";

type Adozione = Schemi["AdozioneMiaRisposta"];

// Ciò che ho sostenuto, nell'area riservata (SOS-07), con il totale dell'anno (SOS-08 AC-07).
export function Sostegni() {
  const { t } = useTranslation();
  const { dati, errore } = useLettura(() => api.GET("/api/v1/me/sostegni"), "sostegni");
  const totali = useLettura(() => api.GET("/api/v1/me/riepiloghi"), "totali");
  const crediti = useLettura(() => api.GET("/api/v1/me/crediti"), "crediti");
  const anno = Number(oggi().slice(0, 4));
  const totale = totali.dati?.find((r) => r.anno === anno)?.totaleCentesimi ?? 0;
  const attivi = crediti.dati?.filter((c) => c.stato === "attivo").length ?? 0;

  return (
    <section aria-label={t("sostegni.titolo")}>
      <h2>{t("sostegni.titolo")}</h2>
      {errore && <Avviso tipo="errore">{errore}</Avviso>}
      {!dati && !errore && <Caricamento testo={t("comune.caricamento")} />}
      {totali.dati && <p>{t("donazioni.totaleAnno", { anno, importo: inEuro(totale) })}</p>}
      {attivi > 0 && (
        <Avviso tipo="attenzione">
          {t("crediti.daUsare", { count: attivi })} <Link to="/crediti">{t("crediti.apri")}</Link>
        </Avviso>
      )}
      <IonButton routerLink="/donazioni" fill="outline">
        {t("donazioni.titolo")}
      </IonButton>
      {dati?.bambinoDaTrovare && <Avviso tipo="attenzione">{t("sostegni.bambinoDaTrovare")}</Avviso>}
      {dati && !dati.bambinoDaTrovare && dati.adozioni.length + dati.interventi.length + dati.inAttesa.length === 0 && <p>{t("sostegni.nessuno")}</p>}
      {dati && dati.adozioni.length > 0 && (
        <>
          <h3>{t("sostegni.adozioni")}</h3>
          <ul className="righe-carrello" aria-label={t("sostegni.adozioni")}>
            {dati.adozioni.map((a) => (
              <li key={a.id}>
                <RigaAdozione adozione={a} />
              </li>
            ))}
          </ul>
        </>
      )}
      {dati && dati.interventi.length + dati.inAttesa.length > 0 && (
        <>
          <h3>{t("sostegni.interventi")}</h3>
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
    </section>
  );
}

function RigaAdozione({ adozione: a }: { adozione: Adozione }) {
  const { t } = useTranslation();
  const [rinnova, setRinnova] = useState(false);
  const dettagli = [t("sostegni.anni", { count: a.eta }), a.distretto, a.scuola, a.classe, a.compleanno && t("sostegni.compleanno", { giorno: giornoEMese(a.compleanno) })];
  return (
    <div>
      {a.codiceBambino ? <Link to={`/sostegni/${a.codiceBambino}`}>{a.nomeBambino}</Link> : <strong>{a.nomeBambino}</strong>}
      <br />
      <span className="nota">{dettagli.filter(Boolean).join(" · ")}</span>
      <p>
        {a.annualita.map((x) => `${x.anno}: ${t(`sostegni.annualita.${x.stato}`)}`).join(" · ")}
        {a.fine && ` · ${t("sostegni.chiusa", { data: dataLeggibile(a.fine) })}`}
      </p>
      {a.storia && <p style={{ whiteSpace: "pre-line" }}>{a.storia}</p>}
      {!a.consensoFoto && a.stato === "attiva" && <p className="nota">{t("sostegni.senzaFoto")}</p>}
      {a.annoDaRinnovare !== null && !rinnova && (
        <IonButton size="small" onClick={() => setRinnova(true)}>
          {t("sostegni.rinnova", { anno: a.annoDaRinnovare })}
        </IonButton>
      )}
      {a.annoDaRinnovare !== null && rinnova && <Rinnovo adozione={a} />}
    </div>
  );
}

function Rinnovo({ adozione }: { adozione: Adozione }) {
  const { t } = useTranslation();
  const { paga, inCorso, errore } = usePagamento();
  return (
    <div>
      <p>{t("sostegni.rinnovoSpiega", { nome: adozione.nomeBambino, anno: adozione.annoDaRinnovare, importo: inEuro(adozione.importoAnnualeCentesimi) })}</p>
      <ScegliMetodo inCorso={inCorso} errore={errore} paga={(metodo) => void paga(() => api.POST("/api/v1/me/adozioni/{id}/rinnovo", { params: { path: { id: adozione.id } }, body: { regolaAccettata: true, metodo } }))} />
    </div>
  );
}
