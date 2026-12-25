import { IonButton } from "@ionic/react";
import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Avviso } from "../../../componenti/Avviso";
import { CampoTesto } from "../../../componenti/CampoTesto";
import { api } from "../../../servizi/api";
import { useInvio } from "../../../servizi/useInvio";

// Aggiunta di un bambino alla famiglia (AMM-02 AC-01): il codice BAM arriva alla conferma della scheda.
export function FormBambino({ famigliaId, aggiunto }: { famigliaId: string; aggiunto: () => void }) {
  const { t } = useTranslation();
  const [nome, setNome] = useState("");
  const [cognome, setCognome] = useState("");
  const [dataNascita, setDataNascita] = useState("");
  const [villaggio, setVillaggio] = useState("");
  const [scuola, setScuola] = useState("");
  const [classe, setClasse] = useState("");
  const [storia, setStoria] = useState("");
  const invio = useInvio();

  async function invia(evento: FormEvent) {
    evento.preventDefault();
    const esito = await invio.invia(() =>
      api.POST("/api/v1/famiglie/{id}/bambini", {
        params: { path: { id: famigliaId } },
        body: {
          nome: nome.trim(),
          cognome: cognome.trim() || undefined,
          dataNascita,
          villaggio: villaggio.trim(),
          scuola: scuola.trim() || undefined,
          classe: classe.trim() || undefined,
          storia: storia.trim() || undefined,
        },
      }),
    );
    if (!esito.ok) return;
    setNome("");
    setCognome("");
    setDataNascita("");
    setVillaggio("");
    setScuola("");
    setClasse("");
    setStoria("");
    aggiunto();
  }

  const errori = invio.campi;
  return (
    <form onSubmit={invia} noValidate aria-label={t("famiglie.bambini.aggiungi")}>
      <CampoTesto etichetta={t("famiglie.bambini.nome")} valore={nome} cambia={setNome} name="nome" maxlength={100} errore={errori.nome} />
      <CampoTesto etichetta={t("famiglie.bambini.cognome")} valore={cognome} cambia={setCognome} name="cognome" maxlength={100} errore={errori.cognome} />
      <CampoTesto etichetta={t("famiglie.bambini.dataNascita")} valore={dataNascita} cambia={setDataNascita} name="dataNascita" type="date" errore={errori.dataNascita} />
      <CampoTesto etichetta={t("famiglie.villaggio")} valore={villaggio} cambia={setVillaggio} name="villaggio" maxlength={100} errore={errori.villaggio} />
      <CampoTesto etichetta={t("famiglie.bambini.scuola")} valore={scuola} cambia={setScuola} name="scuola" maxlength={150} errore={errori.scuola} />
      <CampoTesto etichetta={t("famiglie.bambini.classe")} valore={classe} cambia={setClasse} name="classe" maxlength={50} errore={errori.classe} />
      <CampoTesto etichetta={t("famiglie.bambini.storia")} valore={storia} cambia={setStoria} name="storia" maxlength={5000} errore={errori.storia} />
      {invio.errore && <Avviso tipo="errore">{invio.errore}</Avviso>}
      <IonButton type="submit" disabled={invio.inCorso}>
        {t("famiglie.bambini.aggiungi")}
      </IonButton>
    </form>
  );
}
