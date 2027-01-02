import { IonButton, useIonViewWillEnter } from "@ionic/react";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { Avviso } from "../../../componenti/Avviso";
import { CampoTesto } from "../../../componenti/CampoTesto";
import { Caricamento } from "../../../componenti/Caricamento";
import { PaginaGestione } from "../../../componenti/PaginaGestione";
import { Paginazione } from "../../../componenti/Paginazione";
import { api, type Schemi } from "../../../servizi/api";
import { useInvio } from "../../../servizi/useInvio";
import { AREA_GESTIONE } from "../../../sessione/PaginaAmministratore";

// Le schede dei bambini per i volontari (VOL-02): si cercano per nome, codice o villaggio.
export default function Bambini() {
  const { t } = useTranslation();
  const [testo, setTesto] = useState("");
  const [cercato, setCercato] = useState({ testo: "", page: 1 });
  const [elenco, setElenco] = useState<Schemi["ElencoSchedeRisposta"] | null>(null);
  const { invia: leggi, errore } = useInvio();

  const ultima = useRef(0); // vale solo la risposta dell'ultima ricerca
  const carica = useCallback(async () => {
    const questa = ++ultima.current;
    const esito = await leggi(() => api.GET("/api/v1/bambini", { params: { query: { testo: cercato.testo || undefined, page: cercato.page } } }));
    if (questa === ultima.current && esito.ok && esito.data) setElenco(esito.data);
  }, [leggi, cercato]);

  useEffect(() => {
    void carica();
  }, [carica]);

  const giaVista = useRef(false);
  useIonViewWillEnter(() => {
    if (giaVista.current) void carica();
    giaVista.current = true;
  }, [carica]);

  function cerca(evento: FormEvent) {
    evento.preventDefault();
    setCercato({ testo: testo.trim(), page: 1 });
  }

  return (
    <PaginaGestione titolo={t("bambini.titolo")} indietro={AREA_GESTIONE}>
      <h1>{t("bambini.titolo")}</h1>
      <form onSubmit={cerca} noValidate role="search">
        <CampoTesto etichetta={t("bambini.cerca")} valore={testo} cambia={setTesto} name="testo" maxlength={100} />
        <IonButton type="submit" fill="outline">
          {t("richieste.cerca")}
        </IonButton>
      </form>
      {errore && <Avviso tipo="errore">{errore}</Avviso>}
      {!elenco && !errore && <Caricamento testo={t("comune.caricamento")} />}
      {elenco && (
        <>
          <p role="status">{t("bambini.trovati", { count: elenco.totalItems })}</p>
          <ul className="righe-carrello" aria-label={t("bambini.titolo")}>
            {elenco.items.map((b) => (
              <li key={b.codice}>
                <div>
                  <Link to={`/amministrazione/bambini/${b.codice}`}>{[b.nome, b.cognome].filter(Boolean).join(" ")}</Link>
                </div>
                <span>{[b.codice, t("richieste.eta", { count: b.eta }), b.villaggio, b.stato === "uscito" && t("bambini.uscito")].filter(Boolean).join(" · ")}</span>
              </li>
            ))}
          </ul>
          {elenco.totalItems > elenco.pageSize && <Paginazione pagina={elenco.page} dimensione={elenco.pageSize} totale={elenco.totalItems} vai={(page) => setCercato({ ...cercato, page })} />}
        </>
      )}
    </PaginaGestione>
  );
}
