import { IonButton } from "@ionic/react";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate } from "react-router-dom";
import { Avviso } from "../../../componenti/Avviso";
import { CampoTesto } from "../../../componenti/CampoTesto";
import { Caricamento } from "../../../componenti/Caricamento";
import { PaginaGestione } from "../../../componenti/PaginaGestione";
import { api, type Schemi } from "../../../servizi/api";
import { useInvio } from "../../../servizi/useInvio";

type Famiglia = Schemi["FamigliaRisposta"];
const ELENCO = "/amministrazione/famiglie";

// Elenco delle famiglie e nuova famiglia (AMM-02). Solo l'amministratore: l'API lo ricontrolla.
export default function Famiglie() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [elenco, setElenco] = useState<Famiglia[] | null>(null);
  const [nuova, setNuova] = useState(false);
  const [genitore, setGenitore] = useState("");
  const [villaggio, setVillaggio] = useState("");
  const [distretto, setDistretto] = useState("");
  const lettura = useInvio();
  const creazione = useInvio();
  const { invia: leggi } = lettura;

  useEffect(() => {
    let attuale = true;
    void leggi(() => api.GET("/api/v1/famiglie")).then((esito) => {
      if (attuale && esito.ok && esito.data) setElenco(esito.data);
    });
    return () => {
      attuale = false;
    };
  }, [leggi]);

  const crea = useCallback(
    async (evento: FormEvent) => {
      evento.preventDefault();
      const esito = await creazione.invia(() =>
        api.POST("/api/v1/famiglie", { body: { genitoreTutore: genitore.trim(), villaggio: villaggio.trim(), distretto: distretto.trim() } }),
      );
      if (esito.ok && esito.data) navigate(`${ELENCO}/${esito.data.id}`);
    },
    [creazione, genitore, villaggio, distretto, navigate],
  );

  const errori = creazione.campi;

  return (
    <PaginaGestione titolo={t("famiglie.titolo")} indietro="/area-riservata">
      <h1>{t("famiglie.titolo")}</h1>
      <IonButton onClick={() => setNuova((aperta) => !aperta)} aria-expanded={nuova}>
        {t("famiglie.nuova")}
      </IonButton>

      {nuova && (
        <form className="pagina-modulo" onSubmit={crea} noValidate aria-label={t("famiglie.nuova")}>
          <CampoTesto etichetta={t("famiglie.genitore")} valore={genitore} cambia={setGenitore} name="genitoreTutore" maxlength={150} errore={errori.genitoreTutore} />
          <CampoTesto etichetta={t("famiglie.villaggio")} valore={villaggio} cambia={setVillaggio} name="villaggio" maxlength={100} errore={errori.villaggio} />
          <CampoTesto etichetta={t("famiglie.distretto")} valore={distretto} cambia={setDistretto} name="distretto" maxlength={100} errore={errori.distretto} />
          {creazione.errore && <Avviso tipo="errore">{creazione.errore}</Avviso>}
          <IonButton type="submit" disabled={creazione.inCorso}>
            {t("famiglie.creaFamiglia")}
          </IonButton>
        </form>
      )}

      {lettura.errore && <Avviso tipo="errore">{lettura.errore}</Avviso>}
      {!elenco && !lettura.errore && <Caricamento testo={t("comune.caricamento")} />}
      {elenco && (
        <>
          <p role="status">{t("famiglie.trovate", { count: elenco.length })}</p>
          {elenco.length === 0 ? (
            <p>{t("famiglie.vuoto")}</p>
          ) : (
            <table className="tabella">
              <thead>
                <tr>
                  <th scope="col">{t("famiglie.codice")}</th>
                  <th scope="col">{t("famiglie.genitore")}</th>
                  <th scope="col">{t("famiglie.villaggio")}</th>
                  <th scope="col">{t("famiglie.distretto")}</th>
                  <th scope="col">{t("famiglie.consensi")}</th>
                </tr>
              </thead>
              <tbody>
                {elenco.map((f) => (
                  <tr key={f.id}>
                    <td>{f.codice ?? "—"}</td>
                    <td>
                      <Link to={`${ELENCO}/${f.id}`}>{f.genitoreTutore}</Link>
                    </td>
                    <td>{f.villaggio}</td>
                    <td>{f.distretto}</td>
                    <td>{t("famiglie.consensiSi", { count: Object.values(f.consensi).filter(Boolean).length })}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </>
      )}
    </PaginaGestione>
  );
}
