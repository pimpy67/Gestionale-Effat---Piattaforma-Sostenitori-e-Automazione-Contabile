import { IonButton } from "@ionic/react";
import { useId, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { Avviso } from "../../../componenti/Avviso";
import { Caricamento } from "../../../componenti/Caricamento";
import { PaginaGestione } from "../../../componenti/PaginaGestione";
import { api } from "../../../servizi/api";
import { oggi } from "../../../servizi/date";
import { inEuro } from "../../../servizi/importi";
import { useLettura } from "../../../servizi/useLettura";
import { useSessione } from "../../../sessione/ContestoSessione";
import { AREA_GESTIONE } from "../../../sessione/PaginaAmministratore";

const GRUPPI = ["controllo", "donazioni", "aiuti", "beneficiari", "persone"] as const;

// I numeri dell'associazione, ognuno con il suo elenco (AMM-07, FR-DASH-01). Il volontario vede solo quelli operativi.
export default function VistaInsieme() {
  const { t } = useTranslation();
  const id = useId();
  const { stato } = useSessione();
  const amministratore = stato.fase === "autenticato" && stato.profilo.ruoli.includes("amministratore");
  const [dal, setDal] = useState(`${oggi().slice(0, 4)}-01-01`);
  const [al, setAl] = useState(oggi());
  const [periodo, setPeriodo] = useState({ dal, al });
  const { dati, errore } = useLettura(() => api.GET("/api/v1/vista-insieme", { params: { query: periodo } }), JSON.stringify(periodo));

  function aggiorna(evento: FormEvent) {
    evento.preventDefault();
    setPeriodo({ dal, al });
  }
  const elenco = (voce: string, altro = {}) => `/amministrazione/vista-insieme/${voce}?${new URLSearchParams({ ...periodo, ...altro })}`;

  return (
    <PaginaGestione titolo={t("vista.titolo")} indietro={AREA_GESTIONE}>
      <h1>{t("vista.titolo")}</h1>
      {amministratore && (
        <form className="filtri" aria-label={t("vista.periodo")} noValidate onSubmit={aggiorna}>
          <div className="campo-file">
            <label htmlFor={`${id}-dal`}>{t("vista.dal")}</label>
            <input id={`${id}-dal`} type="date" value={dal} onChange={(e) => setDal(e.target.value)} />
          </div>
          <div className="campo-file">
            <label htmlFor={`${id}-al`}>{t("vista.al")}</label>
            <input id={`${id}-al`} type="date" value={al} onChange={(e) => setAl(e.target.value)} />
          </div>
          <IonButton type="submit" disabled={!dal || !al}>
            {t("vista.aggiorna")}
          </IonButton>
        </form>
      )}
      {amministratore && <p className="nota">{t("vista.nota")}</p>}
      {errore && <Avviso tipo="errore">{errore}</Avviso>}
      {!dati && !errore && <Caricamento testo={t("comune.caricamento")} />}
      {dati &&
        GRUPPI.map((gruppo) => {
          const numeri = dati.numeri.filter((n) => n.gruppo === gruppo);
          if (!numeri.length) return null;
          return (
            <section key={gruppo} aria-label={t(`vista.gruppi.${gruppo}`)}>
              <h2>{t(`vista.gruppi.${gruppo}`)}</h2>
              {gruppo === "controllo" && numeri.every((n) => n.numero === 0) && <p className="nota">{t("vista.tuttoBene")}</p>}
              <ul className="numeri">
                {numeri.map((n) => {
                  const voce = t(`vista.voci.${n.voce}`);
                  const dentro = (
                    <>
                      <strong>{n.totaleCentesimi === null ? n.numero : inEuro(n.totaleCentesimi)}</strong>
                      <span>{voce}</span>
                      {n.totaleCentesimi !== null && <span className="nota">{t("vista.elenco.trovati", { count: n.numero })}</span>}
                      {n.su !== null && <span className="nota">{t("vista.su", { su: n.su })}</span>}
                    </>
                  );
                  return (
                    <li key={n.voce} className={gruppo === "controllo" && n.numero > 0 ? "da-controllare" : undefined}>
                      {amministratore ? <Link to={elenco(n.voce)}>{dentro}</Link> : <div>{dentro}</div>}
                    </li>
                  );
                })}
              </ul>
              {gruppo === "aiuti" && dati.interventiPerTipo.length > 0 && (
                <table className="tabella">
                  <caption>{t("vista.perTipo")}</caption>
                  <thead>
                    <tr>
                      <th scope="col">{t("vista.tipo")}</th>
                      {dati.interventiPerTipo[0]!.stati.map((s) => (
                        <th key={s.stato} scope="col">
                          {t(`vista.stati.${s.stato}`)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {dati.interventiPerTipo.map((c) => (
                      <tr key={c.categoriaId}>
                        <th scope="row">{c.nome}</th>
                        {c.stati.map((s) => (
                          <td key={s.stato}>
                            {amministratore && s.numero > 0 ? (
                              <Link to={elenco(`interventi_${s.stato}`, { categoriaId: c.categoriaId, categoria: c.nome })} aria-label={t("vista.apri", { voce: `${c.nome}, ${t(`vista.stati.${s.stato}`)}`, numero: s.numero })}>
                                {s.numero}
                              </Link>
                            ) : (
                              s.numero
                            )}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </section>
          );
        })}
    </PaginaGestione>
  );
}
