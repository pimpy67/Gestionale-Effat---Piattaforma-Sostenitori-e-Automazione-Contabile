import { IonAlert, IonButton } from "@ionic/react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Avviso } from "../../../componenti/Avviso";
import { Distintivo } from "../../../componenti/Distintivo";
import { Caricamento } from "../../../componenti/Caricamento";
import { PaginaGestione } from "../../../componenti/PaginaGestione";
import { api, type Schemi } from "../../../servizi/api";
import { inEuro } from "../../../servizi/importi";
import { useInvio } from "../../../servizi/useInvio";
import { useSessione } from "../../../sessione/ContestoSessione";
import { puoGestire } from "../../../sessione/PaginaAmministratore";
import { FotoRichiesta } from "./FotoRichiesta";
import { PercorsoRichiesta } from "./PercorsoRichiesta";
import { RimandoRichiesta } from "./RimandoRichiesta";
import { FormRichiesta, type DatiRichiesta } from "./FormRichiesta";

const ELENCO = "/amministrazione/richieste";

// Scheda di una richiesta (AMM-01 AC-06): la bozza si corregge, si approva o si cancella; dopo si correggono testi e foto,
// e il costo fino al primo pagamento (AC-04). Una richiesta chiusa si legge soltanto.
// Il volontario abilitato corregge solo le bozze e cancella solo le sue: approvare spetta all'amministratore (AC-03).
export default function SchedaRichiesta() {
  const { t } = useTranslation();
  const { id = "" } = useParams();
  const naviga = useNavigate();
  const { stato } = useSessione();
  const amministratore = stato.fase === "autenticato" && puoGestire(stato.profilo);
  const [richiesta, setRichiesta] = useState<Schemi["RichiestaRisposta"] | null>(null);
  const [salvata, setSalvata] = useState(false);
  const [chiediCancella, setChiediCancella] = useState(false);
  const [daSalvare, setDaSalvare] = useState(false);
  const [chiediApprova, setChiediApprova] = useState(false);
  const [approvaDa, setApprovaDa] = useState<"alto" | "basso">("basso"); // l'errore si mostra vicino al pulsante usato
  const [approvata, setApprovata] = useState(false);
  const { invia: leggi, errore: erroreLettura } = useInvio();
  const modifica = useInvio();
  const approvazione = useInvio();
  const percorso = { params: { path: { id } } };

  useEffect(() => {
    let attuale = true;
    void leggi(() => api.GET("/api/v1/richieste/{id}", { params: { path: { id } } })).then((esito) => {
      if (attuale && esito.ok && esito.data) setRichiesta(esito.data);
    });
    return () => {
      attuale = false;
    };
  }, [leggi, id]);

  async function salva(dati: DatiRichiesta) {
    setSalvata(false);
    setApprovata(false);
    const esito = await modifica.invia(() => api.PATCH("/api/v1/richieste/{id}", { ...percorso, body: dati }));
    if (!esito.ok || !esito.data) return;
    setRichiesta(esito.data);
    setSalvata(true);
  }

  async function approva() {
    setSalvata(false);
    const esito = await approvazione.invia(() => api.POST("/api/v1/richieste/{id}/approvazione", percorso));
    if (!esito.ok || !esito.data) return;
    setRichiesta(esito.data);
    setApprovata(true);
  }

  async function cancella() {
    setSalvata(false);
    const esito = await modifica.invia(() => api.DELETE("/api/v1/richieste/{id}", percorso));
    if (esito.ok) naviga(ELENCO, { replace: true });
  }

  // Lo stesso pulsante in cima e in fondo alla pagina: sotto ci sono il modulo e le foto, e in fondo non si trovava.
  const pulsanteApprova = (dove: "alto" | "basso") => (
    <>
      <p className="nota">{t(daSalvare ? "richieste.salvaPrima" : "richieste.notaApprovazione")}</p>
      {approvazione.errore && approvaDa === dove && <Avviso tipo="errore">{approvazione.errore}</Avviso>}
      <IonButton
        disabled={daSalvare || modifica.inCorso || approvazione.inCorso}
        onClick={() => {
          setApprovaDa(dove);
          setChiediApprova(true);
        }}
      >
        {t("richieste.approva")}
      </IonButton>
    </>
  );

  return (
    <PaginaGestione titolo={t("richieste.scheda")} indietro={ELENCO}>
      {erroreLettura && <Avviso tipo="errore">{erroreLettura}</Avviso>}
      {!richiesta && !erroreLettura && <Caricamento testo={t("comune.caricamento")} />}
      {richiesta && (
        <>
          <h1>{richiesta.titolo}</h1>
          {approvata && <Avviso tipo="successo">{t("richieste.approvata", { codice: richiesta.codice })}</Avviso>}
          <dl className="dati">
            <dt>{t("richieste.stato")}</dt>
            <dd>
              <Distintivo stato={richiesta.stato}>{t(`richieste.stati.${richiesta.stato}`)}</Distintivo>
            </dd>
            <dt>{t("richieste.codice")}</dt>
            <dd>{richiesta.codice ?? t("richieste.senzaCodice")}</dd>
            <dt>{t("richieste.per")}</dt>
            <dd>
              {amministratore ? (
                <Link to={`/amministrazione/famiglie/${richiesta.famigliaId}`}>{richiesta.beneficiario.nome}</Link>
              ) : (
                (richiesta.beneficiario.nome ?? t("richieste.tipi.famiglia"))
              )}{" "}
              {richiesta.beneficiario.codice}
            </dd>
          </dl>
          {amministratore && <PercorsoRichiesta id={richiesta.id} versione={`${richiesta.stato}/${richiesta.notaRimando}/${richiesta.storia === ""}`} />}
          {(amministratore ? richiesta.stato !== "chiusa" : richiesta.stato === "bozza") ? (
            <>
              <p className="nota">{t(`richieste.note.${richiesta.stato}`)}</p>
              {amministratore && richiesta.stato === "bozza" && <div>{pulsanteApprova("alto")}</div>}
              {richiesta.notaRimando !== null && <RimandoRichiesta richiesta={richiesta} amministratore={amministratore} daSalvare={daSalvare} aggiorna={setRichiesta} />}
              <FormRichiesta key={richiesta.id} titolo={t("richieste.scheda")} iniziale={richiesta} invio={modifica} testoSalva={t("richieste.salva")} salva={(dati) => void salva(dati)} segnalaModifiche={setDaSalvare}>
                {salvata && <Avviso tipo="successo">{t("richieste.salvata")}</Avviso>}
              </FormRichiesta>
              <FotoRichiesta richiestaId={richiesta.id} modificabile perFamiglia={richiesta.beneficiario.tipo === "famiglia"} />
              {richiesta.stato === "bozza" && richiesta.notaRimando === null && <RimandoRichiesta richiesta={richiesta} amministratore={amministratore} daSalvare={daSalvare} aggiorna={setRichiesta} />}
              {amministratore && richiesta.stato === "bozza" && (
                <>
                  <section className="pagina-modulo" aria-labelledby="titolo-approvazione">
                    <h2 id="titolo-approvazione">{t("richieste.approvazione")}</h2>
                    {pulsanteApprova("basso")}
                  </section>
                  <IonAlert
                    isOpen={chiediApprova}
                    header={t("richieste.approvaTitolo")}
                    message={t("richieste.approvaDomanda", { titolo: richiesta.titolo, costo: inEuro(richiesta.costoCentesimi) })}
                    buttons={[
                      { text: t("comune.annulla"), role: "cancel" },
                      { text: t("richieste.approva"), handler: () => void approva() },
                    ]}
                    onDidDismiss={() => setChiediApprova(false)}
                  />
                </>
              )}
              {richiesta.cancellabile && (
                <>
                  <div className="pagina-modulo">
                    <IonButton color="danger" fill="outline" disabled={modifica.inCorso} onClick={() => setChiediCancella(true)}>
                      {t("richieste.cancella")}
                    </IonButton>
                  </div>
                  <IonAlert
                    isOpen={chiediCancella}
                    header={t("richieste.cancellaTitolo")}
                    message={t("richieste.cancellaDomanda", { titolo: richiesta.titolo })}
                    buttons={[
                      { text: t("comune.annulla"), role: "cancel" },
                      { text: t("richieste.cancella"), role: "destructive", handler: () => void cancella() },
                    ]}
                    onDidDismiss={() => setChiediCancella(false)}
                  />
                </>
              )}
            </>
          ) : (
            <>
              {richiesta.stato !== "chiusa" && <p className="nota">{t("richieste.note.soloAmministratore")}</p>}
              <dl className="dati">
                <dt>{t("richieste.categoria")}</dt>
                <dd>{richiesta.categoria.nome}</dd>
                <dt>{t("richieste.costo")}</dt>
                <dd>{inEuro(richiesta.costoCentesimi)}</dd>
                <dt>{t("richieste.storia")}</dt>
                <dd>{richiesta.storia || "—"}</dd>
              </dl>
              <FotoRichiesta richiestaId={richiesta.id} modificabile={false} perFamiglia={richiesta.beneficiario.tipo === "famiglia"} />
            </>
          )}
        </>
      )}
    </PaginaGestione>
  );
}
