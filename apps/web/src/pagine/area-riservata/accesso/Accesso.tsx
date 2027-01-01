import { IonButton } from "@ionic/react";
import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Link, useSearchParams } from "react-router-dom";
import { Avviso } from "../../../componenti/Avviso";
import { CampoTesto } from "../../../componenti/CampoTesto";
import { CodiceQr } from "../../../componenti/CodiceQr";
import { PaginaModulo } from "../../../componenti/PaginaModulo";
import { api, type Schemi } from "../../../servizi/api";
import { useInvio } from "../../../servizi/useInvio";
import { useSessione } from "../../../sessione/ContestoSessione";
import { versoRegistrazione } from "../../../sessione/ritorno";
import { TornaDopoAccesso } from "../../../sessione/TornaDopoAccesso";

type Attivazione = Schemi["AttivazioneRisposta"];
type Fase =
  | { passo: "credenziali" }
  | { passo: "codice"; tokenVerifica: string }
  | { passo: "attivazione"; tokenVerifica: string; attivazione: Attivazione };

// Accesso con email e password (SOS-01, cap. 13.1). Amministratori e volontari aggiungono il
// codice a tempo; al primo accesso attivano l'app di autenticazione (FR-SEC-01).
export default function Accesso() {
  const { t } = useTranslation();
  const { stato, entra } = useSessione();
  const { inCorso, errore, campi, invia } = useInvio();
  const ritorno = useSearchParams()[0].get("ritorno");

  const [fase, setFase] = useState<Fase>({ passo: "credenziali" });
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [codice, setCodice] = useState("");

  // Appena il profilo è caricato si torna alla pagina di partenza (SOS-01 AC-02).
  // L'ospite invece resta qui: può entrare con il suo account.
  if (stato.fase === "autenticato" && stato.profilo.tipo === "utente") return <TornaDopoAccesso />;

  async function inviaCredenziali(evento: FormEvent) {
    evento.preventDefault();
    const esito = await invia(() => api.POST("/api/v1/auth/accesso", { body: { email, password } }));
    if (!esito.ok || !esito.data) return;
    const { passaggio, tokenVerifica, tokenAccesso, scadenzaAccesso, scadenzaSessione } = esito.data;

    if (passaggio === "completato" && tokenAccesso && scadenzaAccesso && scadenzaSessione) {
      entra({ tokenAccesso, scadenzaAccesso, scadenzaSessione });
    } else if (passaggio === "codice" && tokenVerifica) {
      setFase({ passo: "codice", tokenVerifica });
    } else if (passaggio === "attivazione" && tokenVerifica) {
      const attivazione = await invia(() => api.POST("/api/v1/auth/due-passaggi/attivazione", { body: { tokenVerifica } }));
      if (attivazione.ok && attivazione.data) setFase({ passo: "attivazione", tokenVerifica, attivazione: attivazione.data });
    }
  }

  async function inviaCodice(evento: FormEvent) {
    evento.preventDefault();
    if (fase.passo === "credenziali") return;
    const body = { tokenVerifica: fase.tokenVerifica, codice: codice.trim() };
    const esito = await invia(() =>
      fase.passo === "codice"
        ? api.POST("/api/v1/auth/due-passaggi/verifica", { body })
        : api.POST("/api/v1/auth/due-passaggi/conferma", { body }),
    );
    if (esito.ok && esito.data) entra(esito.data);
  }

  function ricomincia() {
    setFase({ passo: "credenziali" });
    setCodice("");
  }

  if (fase.passo !== "credenziali") {
    return (
      <PaginaModulo titolo={t("accesso.titolo")}>
        <form onSubmit={inviaCodice} noValidate>
          {fase.passo === "attivazione" ? (
            <>
              <h1>{t("accesso.attivazione.titolo")}</h1>
              <p>{t("accesso.attivazione.spiegazione")}</p>
              <p className="segreto" aria-label={t("accesso.attivazione.segreto")}>
                {fase.attivazione.segreto}
              </p>
              <CodiceQr testo={fase.attivazione.indirizzoOtpauth} />
              <p>
                <a href={fase.attivazione.indirizzoOtpauth}>{t("accesso.attivazione.apriApp")}</a>
              </p>
              <p>{t("accesso.attivazione.poi")}</p>
            </>
          ) : (
            <>
              <h1>{t("accesso.codice.titolo")}</h1>
              <p>{t("accesso.codice.spiegazione")}</p>
            </>
          )}
          {errore && <Avviso tipo="errore">{errore}</Avviso>}
          <CampoTesto
            etichetta={t("accesso.codice.etichetta")}
            valore={codice}
            cambia={setCodice}
            errore={campi.codice}
            inputmode="numeric"
            autocomplete="one-time-code"
            maxlength={6}
            name="codice"
          />
          <IonButton type="submit" expand="block" disabled={inCorso}>
            {t("accesso.codice.conferma")}
          </IonButton>
          <IonButton fill="clear" expand="block" onClick={ricomincia}>
            {t("accesso.codice.ricomincia")}
          </IonButton>
        </form>
      </PaginaModulo>
    );
  }

  return (
    <PaginaModulo titolo={t("accesso.titolo")}>
      <form onSubmit={inviaCredenziali} noValidate>
        <h1>{t("accesso.titolo")}</h1>
        {errore && <Avviso tipo="errore">{errore}</Avviso>}
        <CampoTesto
          etichetta={t("campi.email")}
          valore={email}
          cambia={setEmail}
          errore={campi.email}
          type="email"
          autocomplete="email"
          name="email"
        />
        <CampoTesto
          etichetta={t("campi.password")}
          valore={password}
          cambia={setPassword}
          errore={campi.password}
          type="password"
          autocomplete="current-password"
          name="password"
        />
        <IonButton type="submit" expand="block" disabled={inCorso}>
          {t("accesso.entra")}
        </IonButton>
      </form>
      <p className="collegamenti-modulo">
        <Link to="/password-dimenticata">{t("accesso.passwordDimenticata")}</Link>
      </p>
      <p className="collegamenti-modulo">
        {t("accesso.nonHaiAccount")} <Link to={versoRegistrazione(ritorno)}>{t("accesso.registrati")}</Link>
      </p>
    </PaginaModulo>
  );
}
