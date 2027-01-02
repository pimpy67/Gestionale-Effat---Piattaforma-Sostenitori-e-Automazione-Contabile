import { IonButton } from "@ionic/react";
import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate } from "react-router-dom";
import { Avviso } from "../../../componenti/Avviso";
import { CampoTesto } from "../../../componenti/CampoTesto";
import { Caricamento } from "../../../componenti/Caricamento";
import { PaginaGestione } from "../../../componenti/PaginaGestione";
import { api, type Schemi } from "../../../servizi/api";
import { useInvio } from "../../../servizi/useInvio";
import { FormFamiglia, type DatiFamiglia } from "./FormFamiglia";
import { AREA_GESTIONE } from "../../../sessione/PaginaAmministratore";

type Famiglia = Schemi["FamigliaRisposta"];
const semplice = (testo: string) => testo.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
const ELENCO = "/amministrazione/famiglie";

// Elenco delle famiglie e nuova famiglia (AMM-02). Solo l'amministratore: l'API lo ricontrolla.
export default function Famiglie() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [elenco, setElenco] = useState<Famiglia[] | null>(null);
  const [testo, setTesto] = useState("");
  const [nuova, setNuova] = useState(false);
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
    async (dati: DatiFamiglia) => {
      const esito = await creazione.invia(() => api.POST("/api/v1/famiglie", { body: dati }));
      if (esito.ok && esito.data) navigate(`${ELENCO}/${esito.data.id}`);
    },
    [creazione, navigate],
  );

  // L'elenco arriva già intero: si filtra mentre si scrive, senza chiedere di nuovo all'API.
  const parole = semplice(testo).split(/\s+/).filter(Boolean);
  const trovate = (elenco ?? []).filter((f) => {
    const dove = semplice([f.codice, f.genitoreTutore, f.villaggio, f.distretto].filter(Boolean).join(" "));
    return parole.every((parola) => dove.includes(parola));
  });

  return (
    <PaginaGestione titolo={t("famiglie.titolo")} indietro={AREA_GESTIONE}>
      <h1>{t("famiglie.titolo")}</h1>
      <IonButton onClick={() => setNuova((aperta) => !aperta)} aria-expanded={nuova}>
        {t("famiglie.nuova")}
      </IonButton>

      {nuova && <FormFamiglia titolo={t("famiglie.nuova")} invio={creazione} testoSalva={t("famiglie.creaFamiglia")} salva={(dati) => void crea(dati)} />}

      {lettura.errore && <Avviso tipo="errore">{lettura.errore}</Avviso>}
      {!elenco && !lettura.errore && <Caricamento testo={t("comune.caricamento")} />}
      {elenco && (
        <>
          {elenco.length > 0 && <CampoTesto etichetta={t("famiglie.cerca")} valore={testo} cambia={setTesto} name="cerca" maxlength={100} />}
          <p role="status">{t("famiglie.trovate", { count: trovate.length })}</p>
          {elenco.length === 0 ? (
            <p>{t("famiglie.vuoto")}</p>
          ) : trovate.length === 0 ? null : (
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
                {trovate.map((f) => (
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
