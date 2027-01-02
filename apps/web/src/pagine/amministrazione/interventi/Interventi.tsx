import { IonButton } from "@ionic/react";
import { useId, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { Avviso } from "../../../componenti/Avviso";
import { Distintivo } from "../../../componenti/Distintivo";
import { CampoTesto } from "../../../componenti/CampoTesto";
import { Caricamento } from "../../../componenti/Caricamento";
import { FiltroPeriodo, type Periodo } from "../../../componenti/FiltroPeriodo";
import { PaginaGestione } from "../../../componenti/PaginaGestione";
import { Paginazione } from "../../../componenti/Paginazione";
import { api } from "../../../servizi/api";
import { dataLeggibile } from "../../../servizi/date";
import { useScarica } from "../../../servizi/scarica";
import { useLettura } from "../../../servizi/useLettura";
import { useSessione } from "../../../sessione/ContestoSessione";
import { AREA_GESTIONE } from "../../../sessione/PaginaAmministratore";

const VISTE = ["da_rendicontare", "rendicontati"] as const;

// Gli aiuti pagati e le prove che mancano, dal più vecchio (VOL-01, VOL-03 AC-01).
export default function Interventi() {
  const { t } = useTranslation();
  const idVista = useId();
  const [testo, setTesto] = useState("");
  const [query, setQuery] = useState<{ mostra: (typeof VISTE)[number]; page: number; testo?: string } & Periodo>({ mostra: "da_rendicontare", page: 1 });
  const { dati, errore } = useLettura(() => api.GET("/api/v1/interventi", { params: { query } }), JSON.stringify(query));

  const { stato: sessione } = useSessione();
  const amministratore = sessione.fase === "autenticato" && sessione.profilo.ruoli.includes("amministratore");
  const file = useScarica();

  function cerca(evento: FormEvent) {
    evento.preventDefault();
    setQuery({ ...query, page: 1, testo: testo.trim() || undefined });
  }

  return (
    <PaginaGestione titolo={t("interventi.titolo")} indietro={AREA_GESTIONE}>
      <h1>{t("interventi.titolo")}</h1>
      <p>{t("interventi.spiega")}</p>
      <IonButton routerLink="/amministrazione/consegna">{t("consegne.titolo")}</IonButton>
      <div className="campo-file">
        <label htmlFor={idVista}>{t("adozioni.mostra")}</label>
        <select id={idVista} value={query.mostra} onChange={(e) => setQuery({ ...query, page: 1, mostra: e.target.value as (typeof VISTE)[number] })}>
          {VISTE.map((v) => (
            <option key={v} value={v}>
              {t(`interventi.viste.${v}`)}
            </option>
          ))}
        </select>
      </div>
      <form onSubmit={cerca} noValidate role="search">
        <CampoTesto etichetta={t("interventi.cerca")} valore={testo} cambia={setTesto} name="testo" maxlength={100} />
        <IonButton type="submit" fill="outline">
          {t("richieste.cerca")}
        </IonButton>
      </form>
      <FiltroPeriodo etichetta={t("filtro.aiuti")} scegli={(p) => setQuery({ ...query, dal: undefined, al: undefined, ...p, page: 1 })} file={file} scarica={amministratore ? () => void file.scarica("aiuti.csv", () => api.GET("/api/v1/interventi/csv", { params: { query: { ...query, page: undefined } }, parseAs: "blob" })) : undefined} />
      {errore && <Avviso tipo="errore">{errore}</Avviso>}
      {!dati && !errore && <Caricamento testo={t("comune.caricamento")} />}
      {dati && (
        <>
          <p role="status">{t("interventi.trovati", { count: dati.totalItems })}</p>
          <ul className="righe-carrello" aria-label={t("interventi.titolo")}>
            {dati.items.map((i) => (
              <li key={i.id}>
                <div>
                  <Link to={`/amministrazione/interventi/${i.id}`}>{i.titolo ?? i.categoria}</Link>
                  <br />
                  <span className="nota">{[i.beneficiario, i.villaggio, i.titolo && i.categoria, t(i.consegna ? "interventi.consegnatoIl" : "interventi.pagatoIl", { data: dataLeggibile(i.dal) })].filter(Boolean).join(" · ")}</span>
                  {i.proveMancanti.length > 0 && (
                    <>
                      <br />
                      {t("interventi.mancano", { prove: i.proveMancanti.join(", ") })}
                    </>
                  )}
                </div>
                <Distintivo stato={i.stato}>{t(`sostegni.stati.${i.stato}`)}</Distintivo>
              </li>
            ))}
          </ul>
          {dati.totalItems > dati.pageSize && <Paginazione pagina={dati.page} dimensione={dati.pageSize} totale={dati.totalItems} vai={(page) => setQuery({ ...query, page })} />}
        </>
      )}
    </PaginaGestione>
  );
}
