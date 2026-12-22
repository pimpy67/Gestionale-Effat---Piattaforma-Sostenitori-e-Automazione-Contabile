import { IonButton } from "@ionic/react";
import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Link, useSearchParams } from "react-router-dom";
import { Avviso } from "../../../componenti/Avviso";
import { CampoTesto } from "../../../componenti/CampoTesto";
import { PaginaModulo } from "../../../componenti/PaginaModulo";
import { api } from "../../../servizi/api";
import { useInvio } from "../../../servizi/useInvio";

// Il link dell'email "Scegli una nuova password" (FR-SEC-01). Dopo il cambio tutte le
// sessioni si chiudono, quindi si rientra con la nuova password.
export default function NuovaPassword() {
  const { t } = useTranslation();
  const [parametri] = useSearchParams();
  const token = parametri.get("token");
  const { inCorso, errore, campi, invia } = useInvio();
  const [password, setPassword] = useState("");
  const [fatto, setFatto] = useState(false);

  async function inviaModulo(evento: FormEvent) {
    evento.preventDefault();
    if (!token) return;
    const esito = await invia(() => api.POST("/api/v1/auth/password/reimpostazione", { body: { token, password } }));
    if (esito.ok) setFatto(true);
  }

  return (
    <PaginaModulo titolo={t("nuovaPassword.titolo")}>
      <h1>{t("nuovaPassword.titolo")}</h1>
      {!token ? (
        <>
          <Avviso tipo="errore">{t("nuovaPassword.linkMancante")}</Avviso>
          <p className="collegamenti-modulo">
            <Link to="/password-dimenticata">{t("nuovaPassword.chiediNuovo")}</Link>
          </p>
        </>
      ) : fatto ? (
        <>
          <Avviso tipo="successo">{t("nuovaPassword.fatto")}</Avviso>
          <IonButton expand="block" routerLink="/accesso" routerDirection="root">
            {t("nuovaPassword.accedi")}
          </IonButton>
        </>
      ) : (
        <>
          <form onSubmit={inviaModulo} noValidate>
            {errore && <Avviso tipo="errore">{errore}</Avviso>}
            <CampoTesto
              etichetta={t("campi.nuovaPassword")}
              valore={password}
              cambia={setPassword}
              errore={campi.password}
              aiuto={t("campi.regolaPassword")}
              type="password"
              autocomplete="new-password"
              name="password"
            />
            <IonButton type="submit" expand="block" disabled={inCorso}>
              {t("nuovaPassword.salva")}
            </IonButton>
          </form>
          {/* Link scaduto o già usato: se ne chiede un altro */}
          {errore && (
            <p className="collegamenti-modulo">
              <Link to="/password-dimenticata">{t("nuovaPassword.chiediNuovo")}</Link>
            </p>
          )}
        </>
      )}
    </PaginaModulo>
  );
}
