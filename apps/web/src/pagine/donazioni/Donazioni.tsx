import { IonButton } from "@ionic/react";
import { useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { Avviso } from "../../componenti/Avviso";
import { Distintivo } from "../../componenti/Distintivo";
import { Caricamento } from "../../componenti/Caricamento";
import { PaginaGestione } from "../../componenti/PaginaGestione";
import { Paginazione } from "../../componenti/Paginazione";
import { api } from "../../servizi/api";
import { dataLeggibile, oggi } from "../../servizi/date";
import { inEuro } from "../../servizi/importi";
import { useInvio } from "../../servizi/useInvio";
import { useLettura } from "../../servizi/useLettura";

// Storico delle donazioni con il totale per anno (SOS-08).
export default function Donazioni() {
  const { t } = useTranslation();
  const idAnno = useId();
  const [anno, setAnno] = useState<number | undefined>();
  const [pagina, setPagina] = useState(1);
  const elenco = useLettura(() => api.GET("/api/v1/me/donazioni", { params: { query: { page: pagina, anno } } }), `${pagina}/${anno ?? ""}`);
  const totali = useLettura(() => api.GET("/api/v1/me/riepiloghi"), "totali");
  const copia = useInvio();
  const [chiesta, setChiesta] = useState<number | null>(null);
  const scelto = anno ?? Number(oggi().slice(0, 4));
  const totale = totali.dati?.find((r) => r.anno === scelto)?.totaleCentesimi ?? 0;
  const errore = elenco.errore ?? totali.errore;

  async function chiediCopia(quale: number) {
    const esito = await copia.invia(() => api.POST("/api/v1/me/richieste-certificazione", { body: { anno: quale } }));
    if (esito.ok) setChiesta(quale);
  }

  return (
    <PaginaGestione titolo={t("donazioni.titolo")} indietro="/area-riservata">
      <h1>{t("donazioni.titolo")}</h1>
      {errore && <Avviso tipo="errore">{errore}</Avviso>}
      {!elenco.dati && !errore && <Caricamento testo={t("comune.caricamento")} />}
      {elenco.dati && (
        <>
          <p>
            <strong>{t("donazioni.totaleAnno", { anno: scelto, importo: inEuro(totale) })}</strong>
          </p>
          <div className="campo-file">
            <label htmlFor={idAnno}>{t("donazioni.anno")}</label>
            <select
              id={idAnno}
              value={anno ?? ""}
              onChange={(e) => {
                setAnno(e.target.value ? Number(e.target.value) : undefined);
                setPagina(1);
              }}
            >
              <option value="">{t("donazioni.tutti")}</option>
              {totali.dati?.map((r) => (
                <option key={r.anno} value={r.anno}>
                  {r.anno}
                </option>
              ))}
            </select>
          </div>
          {elenco.dati.items.length === 0 ? (
            <p>
              {t("donazioni.nessuna")} <Link to="/vetrina">{t("vetrina.apri")}</Link>
            </p>
          ) : (
            <ul className="righe-carrello" aria-label={t("donazioni.titolo")}>
              {elenco.dati.items.map((d) => (
                <li key={d.id}>
                  <div>
                    <Link to={`/donazioni/${d.id}`}>{d.quote.map((q) => q.nome).join(", ")}</Link>
                    <br />
                    <span className="nota">
                      {dataLeggibile(d.data)} · {t(`donazioni.metodi.${d.metodo}`, { defaultValue: d.metodo })}
                    </span>{" "}
                    <Distintivo stato={d.stato}>{t(`donazioni.stati.${d.stato}`)}</Distintivo>
                  </div>
                  <strong className="importo">{inEuro(d.importoCentesimi)}</strong>
                </li>
              ))}
            </ul>
          )}
          {elenco.dati.totalItems > elenco.dati.pageSize && <Paginazione pagina={elenco.dati.page} dimensione={elenco.dati.pageSize} totale={elenco.dati.totalItems} vai={setPagina} />}
          {(totali.dati?.length ?? 0) > 0 && (
            <>
              <h2>{t("donazioni.certificazione.titolo")}</h2>
              <p>{t("donazioni.certificazione.spiegazione")}</p>
              {copia.errore && <Avviso tipo="errore">{copia.errore}</Avviso>}
              {chiesta === scelto ? (
                <Avviso tipo="successo">{t("donazioni.certificazione.chiesta", { anno: scelto })}</Avviso>
              ) : (
                <IonButton fill="outline" disabled={copia.inCorso} onClick={() => void chiediCopia(scelto)}>
                  {t("donazioni.certificazione.chiedi", { anno: scelto })}
                </IonButton>
              )}
            </>
          )}
        </>
      )}
    </PaginaGestione>
  );
}
