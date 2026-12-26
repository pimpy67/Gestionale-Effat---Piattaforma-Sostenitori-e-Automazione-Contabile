import { IonButton } from "@ionic/react";
import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Avviso } from "../../../componenti/Avviso";
import { CampoTesto } from "../../../componenti/CampoTesto";
import { api, type Schemi } from "../../../servizi/api";
import { useInvio } from "../../../servizi/useInvio";

interface Proprieta {
  famigliaId: string;
  bambino?: Schemi["BambinoRisposta"]; // presente = si modifica, assente = si aggiunge
  salvato: () => void;
  annulla?: () => void;
}

// Aggiunta o modifica di un bambino (AMM-02): il codice BAM arriva alla conferma della scheda e poi non cambia.
export function FormBambino({ famigliaId, bambino, salvato, annulla }: Proprieta) {
  const { t } = useTranslation();
  const [nome, setNome] = useState(bambino?.nome ?? "");
  const [cognome, setCognome] = useState(bambino?.cognome ?? "");
  const [dataNascita, setDataNascita] = useState(bambino?.dataNascita ?? "");
  const [villaggio, setVillaggio] = useState(bambino?.villaggio ?? "");
  const [scuola, setScuola] = useState(bambino?.scuola ?? "");
  const [classe, setClasse] = useState(bambino?.classe ?? "");
  const [storia, setStoria] = useState(bambino?.storia ?? "");
  const invio = useInvio();
  // Il nome e la data per cui l'API ha avvisato: se cambiano, la conferma non vale più.
  const [avvisato, setAvvisato] = useState<string | null>(null);
  const chiave = `${dataNascita} ${nome.trim()}`;
  const doppione = avvisato === chiave;

  async function salva(confermaDoppione?: true) {
    setAvvisato(null);
    const obbligatori = { nome: nome.trim(), dataNascita, villaggio: villaggio.trim() };
    if (bambino) {
      // null svuota il campo: così un dato facoltativo sbagliato si può anche togliere.
      const facoltativi = { cognome: cognome.trim() || null, scuola: scuola.trim() || null, classe: classe.trim() || null, storia: storia.trim() || null };
      const esito = await invio.invia(() =>
        api.PATCH("/api/v1/famiglie/bambini/{bambinoId}", { params: { path: { bambinoId: bambino.id } }, body: { ...obbligatori, ...facoltativi } }),
      );
      if (esito.ok) salvato();
      return;
    }
    const facoltativi = {
      cognome: cognome.trim() || undefined,
      scuola: scuola.trim() || undefined,
      classe: classe.trim() || undefined,
      storia: storia.trim() || undefined,
    };
    const esito = await invio.invia(async () => {
      const risposta = await api.POST("/api/v1/famiglie/{id}/bambini", {
        params: { path: { id: famigliaId } },
        body: { ...obbligatori, ...facoltativi, confermaDoppione },
      });
      if (risposta.response.status === 409) setAvvisato(chiave); // possibile doppione (AMM-02 AC-03)
      return risposta;
    });
    if (!esito.ok) return;
    setNome("");
    setCognome("");
    setDataNascita("");
    setVillaggio("");
    setScuola("");
    setClasse("");
    setStoria("");
    salvato();
  }

  function invia(evento: FormEvent) {
    evento.preventDefault();
    void salva();
  }

  const errori = invio.campi;
  return (
    <form onSubmit={invia} noValidate aria-label={bambino ? t("famiglie.bambini.modifica", { nome: bambino.nome }) : t("famiglie.bambini.aggiungi")}>
      <CampoTesto etichetta={t("famiglie.bambini.nome")} valore={nome} cambia={setNome} name="nome" maxlength={100} errore={errori.nome} />
      <CampoTesto etichetta={t("famiglie.bambini.cognome")} valore={cognome} cambia={setCognome} name="cognome" maxlength={100} errore={errori.cognome} />
      <CampoTesto etichetta={t("famiglie.bambini.dataNascita")} valore={dataNascita} cambia={setDataNascita} name="dataNascita" type="date" errore={errori.dataNascita} />
      <CampoTesto etichetta={t("famiglie.villaggio")} valore={villaggio} cambia={setVillaggio} name="villaggio" maxlength={100} errore={errori.villaggio} />
      <CampoTesto etichetta={t("famiglie.bambini.scuola")} valore={scuola} cambia={setScuola} name="scuola" maxlength={150} errore={errori.scuola} />
      <CampoTesto etichetta={t("famiglie.bambini.classe")} valore={classe} cambia={setClasse} name="classe" maxlength={50} errore={errori.classe} />
      <CampoTesto etichetta={t("famiglie.bambini.storia")} valore={storia} cambia={setStoria} name="storia" maxlength={5000} errore={errori.storia} />
      {invio.errore && avvisato === null && <Avviso tipo="errore">{invio.errore}</Avviso>}
      {invio.errore && doppione && (
        <>
          <Avviso tipo="attenzione">{invio.errore}</Avviso>
          <IonButton fill="outline" disabled={invio.inCorso} onClick={() => void salva(true)}>
            {t("famiglie.bambini.confermaDoppione")}
          </IonButton>
        </>
      )}
      <IonButton type="submit" disabled={invio.inCorso}>
        {t(bambino ? "famiglie.salvaModifiche" : "famiglie.bambini.aggiungi")}
      </IonButton>
      {annulla && (
        <IonButton fill="clear" disabled={invio.inCorso} onClick={annulla}>
          {t("comune.annulla")}
        </IonButton>
      )}
    </form>
  );
}
