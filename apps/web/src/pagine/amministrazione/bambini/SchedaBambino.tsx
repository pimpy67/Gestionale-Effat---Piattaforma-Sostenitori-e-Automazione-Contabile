import { IonButton } from "@ionic/react";
import { useEffect, useId, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { useParams } from "react-router-dom";
import { Avviso } from "../../../componenti/Avviso";
import { CampoTesto } from "../../../componenti/CampoTesto";
import { Caricamento } from "../../../componenti/Caricamento";
import { PaginaGestione } from "../../../componenti/PaginaGestione";
import { api, type Schemi } from "../../../servizi/api";
import { useInvio } from "../../../servizi/useInvio";
import { useSessione } from "../../../sessione/ContestoSessione";
import { puoGestire } from "../../../sessione/PaginaAmministratore";
import { FotoBambino } from "../famiglie/FotoBambino";
import { NotizieBambino } from "../famiglie/NotizieBambino";
import { PagelleBambino } from "../famiglie/PagelleBambino";
import { RichiesteBeneficiario } from "../richieste/RichiesteBeneficiario";

type Scheda = Schemi["SchedaBambinoRisposta"];

// La scheda di un bambino per i volontari (VOL-02): tutti la leggono; chi è abilitato aggiorna scuola, classe e
// storia e aggiunge foto, pagelle e notizie. Nome, nascita e famiglia li cambia solo l'amministratore.
export default function SchedaBambino() {
  const { t } = useTranslation();
  const { codice = "" } = useParams();
  const { stato } = useSessione();
  const abilitato = stato.fase === "autenticato" && puoGestire(stato.profilo, "aggiorna_schede");
  const amministratore = stato.fase === "autenticato" && stato.profilo.ruoli.includes("amministratore");
  const vedeRichieste = stato.fase === "autenticato" && puoGestire(stato.profilo, "prepara_richieste");
  const [scheda, setScheda] = useState<Scheda | null>(null);
  const { invia: leggi, errore } = useInvio();

  useEffect(() => {
    let attuale = true;
    void leggi(() => api.GET("/api/v1/bambini/{codice}", { params: { path: { codice } } })).then((esito) => {
      if (attuale && esito.ok && esito.data) setScheda(esito.data);
    });
    return () => {
      attuale = false;
    };
  }, [leggi, codice]);

  const riga = (nome: string, valore: string | null) => (
    <>
      <dt>{nome}</dt>
      <dd>{valore ?? "—"}</dd>
    </>
  );

  return (
    <PaginaGestione titolo={t("bambini.scheda")} indietro="/amministrazione/bambini">
      {errore && <Avviso tipo="errore">{errore}</Avviso>}
      {!scheda && !errore && <Caricamento testo={t("comune.caricamento")} />}
      {scheda && (
        <>
          <h1>{[scheda.nome, scheda.cognome].filter(Boolean).join(" ")}</h1>
          <dl className="dati">
            {riga(t("bambini.codice"), scheda.codice)}
            {riga(t("bambini.eta"), t("richieste.eta", { count: scheda.eta }))}
            {riga(t("famiglie.villaggio"), scheda.villaggio)}
            {riga(t("famiglie.distretto"), scheda.distretto)}
            {riga(t("bambini.famiglia"), scheda.codiceFamiglia)}
            {scheda.uscitoIl && riga(t("bambini.uscito"), `${new Date(scheda.uscitoIl).toLocaleDateString("it-IT")} · ${scheda.motivoUscita ?? ""}`)}
            {!abilitato && (
              <>
                {riga(t("famiglie.bambini.scuola"), scheda.scuola)}
                {riga(t("famiglie.bambini.classe"), scheda.classe)}
                {riga(t("famiglie.bambini.storia"), scheda.storia)}
              </>
            )}
          </dl>
          {vedeRichieste && <RichiesteBeneficiario codice={scheda.codice} />}
          {abilitato ? (
            <>
              <FormScheda scheda={scheda} salvata={setScheda} />
              {!amministratore && <p className="nota">{t("bambini.riservate")}</p>}
              <FotoBambino codice={scheda.codice} gestisci={amministratore} />
              <NotizieBambino codice={scheda.codice} soloScrittura={!amministratore} />
              <PagelleBambino codice={scheda.codice} soloScrittura={!amministratore} />
            </>
          ) : (
            <p className="nota">{t("bambini.nonAbilitato")}</p>
          )}
        </>
      )}
    </PaginaGestione>
  );
}

function FormScheda({ scheda, salvata }: { scheda: Scheda; salvata: (scheda: Scheda) => void }) {
  const { t } = useTranslation();
  const id = useId();
  const invio = useInvio();
  const [scuola, setScuola] = useState(scheda.scuola ?? "");
  const [classe, setClasse] = useState(scheda.classe ?? "");
  const [storia, setStoria] = useState(scheda.storia ?? "");
  const [fatto, setFatto] = useState(false);

  async function salva(evento: FormEvent) {
    evento.preventDefault();
    setFatto(false);
    // Solo i campi cambiati, così non si sovrascrive quello che nel frattempo ha corretto un altro. null svuota.
    const body: Schemi["AggiornaSchedaDto"] = {};
    if (scuola.trim() !== (scheda.scuola ?? "")) body.scuola = scuola.trim() || null;
    if (classe.trim() !== (scheda.classe ?? "")) body.classe = classe.trim() || null;
    if (storia.trim() !== (scheda.storia ?? "")) body.storia = storia.trim() || null;
    const esito = await invio.invia(() => api.PATCH("/api/v1/bambini/{codice}", { params: { path: { codice: scheda.codice } }, body }));
    if (!esito.ok || !esito.data) return;
    salvata(esito.data);
    setFatto(true);
  }

  return (
    <form className="pagina-modulo" onSubmit={(e) => void salva(e)} noValidate aria-label={t("bambini.scheda")}>
      <CampoTesto etichetta={t("famiglie.bambini.scuola")} valore={scuola} cambia={setScuola} name="scuola" maxlength={150} errore={invio.campi.scuola} />
      <CampoTesto etichetta={t("famiglie.bambini.classe")} valore={classe} cambia={setClasse} name="classe" maxlength={50} errore={invio.campi.classe} />
      <div className="campo-file">
        <label htmlFor={id}>{t("famiglie.bambini.storia")}</label>
        <textarea id={id} rows={6} maxLength={5000} value={storia} onChange={(e) => setStoria(e.target.value)} />
      </div>
      <p className="nota">{t("bambini.avvisoStoria")}</p>
      <p className="nota">{t("bambini.avvisoSalute")}</p>
      {invio.errore && <Avviso tipo="errore">{invio.errore}</Avviso>}
      {fatto && <Avviso tipo="successo">{t("bambini.salvata")}</Avviso>}
      <IonButton type="submit" disabled={invio.inCorso}>
        {t("famiglie.salvaModifiche")}
      </IonButton>
    </form>
  );
}
