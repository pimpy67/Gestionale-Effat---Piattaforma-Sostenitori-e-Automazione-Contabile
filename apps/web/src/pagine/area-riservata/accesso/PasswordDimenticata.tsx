import { IonButton } from "@ionic/react";
import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { Avviso } from "../../../componenti/Avviso";
import { CampoTesto } from "../../../componenti/CampoTesto";
import { PaginaModulo } from "../../../componenti/PaginaModulo";
import { api } from "../../../servizi/api";
import { useInvio } from "../../../servizi/useInvio";

// Password dimenticata (FR-SEC-01): arriva un link a scadenza e monouso. La risposta è la
// stessa anche per le email che non esistono.
export default function PasswordDimenticata() {
  const { t } = useTranslation();
  const { inCorso, errore, campi, invia } = useInvio();
  const [email, setEmail] = useState("");
  const [inviato, setInviato] = useState<string | null>(null);

  async function inviaModulo(evento: FormEvent) {
    evento.preventDefault();
    const esito = await invia(() => api.POST("/api/v1/auth/password/recupero", { body: { email } }));
    if (esito.ok) setInviato(esito.data?.messaggio ?? t("registrazione.controllaEmail"));
  }

  return (
    <PaginaModulo titolo={t("passwordDimenticata.titolo")}>
      <h1>{t("passwordDimenticata.titolo")}</h1>
      {inviato ? (
        <Avviso tipo="successo">{inviato}</Avviso>
      ) : (
        <form onSubmit={inviaModulo} noValidate>
          <p>{t("passwordDimenticata.spiegazione")}</p>
          {errore && <Avviso tipo="errore">{errore}</Avviso>}
          <CampoTesto etichetta={t("campi.email")} valore={email} cambia={setEmail} errore={campi.email} type="email" autocomplete="email" name="email" />
          <IonButton type="submit" expand="block" disabled={inCorso}>
            {t("passwordDimenticata.invia")}
          </IonButton>
        </form>
      )}
      <p className="collegamenti-modulo">
        <Link to="/accesso">{t("passwordDimenticata.tornaAccesso")}</Link>
      </p>
    </PaginaModulo>
  );
}
