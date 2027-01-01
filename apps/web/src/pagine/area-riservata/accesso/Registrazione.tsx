import { IonButton, IonCheckbox } from "@ionic/react";
import { useEffect, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Link, Navigate, useSearchParams } from "react-router-dom";
import { Avviso } from "../../../componenti/Avviso";
import { CampoTesto } from "../../../componenti/CampoTesto";
import { PaginaModulo } from "../../../componenti/PaginaModulo";
import { api } from "../../../servizi/api";
import { useInvio } from "../../../servizi/useInvio";
import { useSessione } from "../../../sessione/ContestoSessione";
import { conRitorno, richiestaDa } from "../../../sessione/ritorno";
import { AvvisoChiuso } from "../../vetrina/AvvisoChiuso";

// Registrazione libera (SOS-01, FR-REG-01): solo identità, email e password; la presa visione
// dell'informativa e il consenso alla newsletter sono caselle separate e non preselezionate.
export default function Registrazione() {
  const { t } = useTranslation();
  const { stato } = useSessione();
  const { inCorso, errore, campi, invia } = useInvio();
  const richiesta = richiestaDa(useSearchParams()[0].get("richiesta"));

  const [nome, setNome] = useState("");
  const [cognome, setCognome] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [informativa, setInformativa] = useState(false);
  const [newsletter, setNewsletter] = useState(false);
  const [inviata, setInviata] = useState<string | null>(null);

  // L'ospite si registra con la stessa email, così ritrova il carrello e non rilegge
  // l'informativa (SOS-01 AC-08). La casella ricompare solo se l'API la chiede ancora
  // (per esempio per una nuova versione dell'informativa). Chi è entrato con il link diretto non ha
  // lasciato l'email e non l'ha letta (FR-REG-08): si registra come tutti gli altri.
  const ospite = stato.fase === "autenticato" && stato.profilo.tipo === "ospite" && stato.profilo.email ? stato.profilo : null;
  const emailOspite = ospite?.email;
  useEffect(() => {
    if (emailOspite) setEmail((attuale) => attuale || emailOspite);
  }, [emailOspite]);
  const chiediInformativa = !ospite || Boolean(campi.presaVisioneInformativa);

  // Chi ha già un account non ha niente da registrare.
  if (stato.fase === "autenticato" && stato.profilo.tipo === "utente") return <Navigate to="/area-riservata" replace />;

  async function inviaModulo(evento: FormEvent) {
    evento.preventDefault();
    const esito = await invia(() =>
      api.POST("/api/v1/auth/registrazione", {
        // L'ospite ha già preso visione dell'informativa in /benvenuto: se la casella è nascosta, il flag è vero.
        body: { nome, cognome, email, password, presaVisioneInformativa: chiediInformativa ? informativa : true, consensoNewsletter: newsletter, richiesta: richiesta ?? undefined },
      }),
    );
    // Stessa risposta per le email già registrate (SOS-01 AC-05): non rivela chi è iscritto.
    if (esito.ok) setInviata(esito.data?.messaggio ?? t("registrazione.controllaEmail"));
  }

  if (inviata) {
    return (
      <PaginaModulo titolo={t("registrazione.titolo")}>
        <h1>{t("registrazione.quasiFatto")}</h1>
        <Avviso tipo="successo">{inviata}</Avviso>
        <p>{t("registrazione.scadenzaLink")}</p>
      </PaginaModulo>
    );
  }

  return (
    <PaginaModulo titolo={t("registrazione.titolo")}>
      <form onSubmit={inviaModulo} noValidate>
        <h1>{t("registrazione.titolo")}</h1>
        <AvvisoChiuso />
        {ospite && <p>{t("registrazione.daOspite")}</p>}
        {errore && <Avviso tipo="errore">{errore}</Avviso>}
        <CampoTesto etichetta={t("campi.nome")} valore={nome} cambia={setNome} errore={campi.nome} autocomplete="given-name" name="nome" />
        <CampoTesto
          etichetta={t("campi.cognome")}
          valore={cognome}
          cambia={setCognome}
          errore={campi.cognome}
          autocomplete="family-name"
          name="cognome"
        />
        <CampoTesto etichetta={t("campi.email")} valore={email} cambia={setEmail} errore={campi.email} type="email" autocomplete="email" name="email" />
        <CampoTesto
          etichetta={t("campi.password")}
          valore={password}
          cambia={setPassword}
          errore={campi.password}
          aiuto={t("campi.regolaPassword")}
          type="password"
          autocomplete="new-password"
          name="password"
        />
        {chiediInformativa && (
          <p>
            <Link to="/informativa-privacy">{t("registrazione.leggiInformativa")}</Link>
          </p>
        )}
        {chiediInformativa && (
          <IonCheckbox
            className="casella-modulo"
            checked={informativa}
            onIonChange={(evento) => setInformativa(evento.detail.checked)}
            labelPlacement="end"
            justify="start"
          >
            {t("registrazione.informativa")}
          </IonCheckbox>
        )}
        {campi.presaVisioneInformativa && <p className="errore-campo">{campi.presaVisioneInformativa}</p>}
        <IonCheckbox
          className="casella-modulo"
          checked={newsletter}
          onIonChange={(evento) => setNewsletter(evento.detail.checked)}
          labelPlacement="end"
          justify="start"
        >
          {t("registrazione.newsletter")}
        </IonCheckbox>
        <IonButton type="submit" expand="block" disabled={inCorso}>
          {t("registrazione.conferma")}
        </IonButton>
      </form>
      <p className="collegamenti-modulo">
        {t("registrazione.haiAccount")} <Link to={richiesta ? conRitorno("/accesso", `/vetrina/${richiesta}`) : "/accesso"}>{t("registrazione.accedi")}</Link>
      </p>
    </PaginaModulo>
  );
}
