import { IonButton } from "@ionic/react";
import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Avviso } from "../../../componenti/Avviso";
import { CampoTesto } from "../../../componenti/CampoTesto";
import { api, type Schemi } from "../../../servizi/api";
import { useInvio } from "../../../servizi/useInvio";

type Padrino = Schemi["PadrinoRisposta"];

// Aggiunge un padrino o ne corregge i dati. Email e telefono possono mancare (ASS-04).
export function FormPadrino({ padrino, annulla, salvato }: { padrino?: Padrino; annulla: () => void; salvato: (padrino: Padrino) => void }) {
  const { t } = useTranslation();
  const invio = useInvio();
  const [nome, setNome] = useState(padrino?.nome ?? "");
  const [cognome, setCognome] = useState(padrino?.cognome ?? "");
  const [email, setEmail] = useState(padrino?.email ?? "");
  const [telefono, setTelefono] = useState(padrino?.telefono ?? "");
  const [indizi, setIndizi] = useState(padrino?.indizi ?? "");
  // Possibile doppione: l'avviso vale per il nome con cui è arrivato.
  const chiave = `${nome.trim()} ${cognome.trim()}`;
  const [avvisato, setAvvisato] = useState<string | null>(null);
  const doppione = !padrino && avvisato === chiave;

  async function salva(confermaDoppione?: true) {
    const body = { nome, cognome, email: email.trim() || null, telefono: telefono.trim() || null, indizi: indizi.trim() || null };
    const esito = await invio.invia(async () => {
      if (padrino) return api.PATCH("/api/v1/sostenitori/{id}", { params: { path: { id: padrino.id } }, body });
      const risposta = await api.POST("/api/v1/sostenitori", { body: { ...body, confermaDoppione } });
      if (risposta.response.status === 409) setAvvisato(chiave);
      return risposta;
    });
    if (esito.ok && esito.data) salvato(esito.data);
  }

  return (
    <form
      className="pagina-modulo"
      noValidate
      aria-label={t(padrino ? "padrini.modifica" : "padrini.aggiungi")}
      onSubmit={(e: FormEvent) => {
        e.preventDefault();
        void salva();
      }}
    >
      <CampoTesto etichetta={t("campi.nome")} valore={nome} cambia={setNome} name="nomePadrino" autocomplete="off" maxlength={100} errore={invio.campi.nome} />
      <CampoTesto etichetta={t("campi.cognome")} valore={cognome} cambia={setCognome} name="cognomePadrino" autocomplete="off" maxlength={100} errore={invio.campi.cognome} />
      <CampoTesto etichetta={t("campi.email")} valore={email} cambia={setEmail} name="emailPadrino" type="email" autocomplete="off" aiuto={t("padrini.aiutoEmail")} errore={invio.campi.email} />
      <CampoTesto etichetta={t("padrini.telefono")} valore={telefono} cambia={setTelefono} name="telefonoPadrino" type="tel" autocomplete="off" maxlength={30} errore={invio.campi.telefono} />
      <CampoTesto etichetta={t("padrini.indizi")} valore={indizi} cambia={setIndizi} name="indizi" maxlength={500} aiuto={t("padrini.aiutoIndizi")} errore={invio.campi.indizi} />
      {invio.errore && <Avviso tipo={doppione ? "attenzione" : "errore"}>{invio.errore}</Avviso>}
      {invio.errore && doppione && (
        <IonButton size="small" fill="outline" disabled={invio.inCorso} onClick={() => void salva(true)}>
          {t("padrini.confermaDoppione")}
        </IonButton>
      )}
      <IonButton type="submit" size="small" disabled={invio.inCorso}>
        {t("padrini.salva")}
      </IonButton>
      <IonButton size="small" fill="clear" onClick={annulla}>
        {t("comune.annulla")}
      </IonButton>
    </form>
  );
}
