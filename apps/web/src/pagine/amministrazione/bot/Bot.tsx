import { IonAlert, IonButton } from "@ionic/react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Avviso } from "../../../componenti/Avviso";
import { Caricamento } from "../../../componenti/Caricamento";
import { PaginaGestione } from "../../../componenti/PaginaGestione";
import { api } from "../../../servizi/api";
import { dataLeggibile } from "../../../servizi/date";
import { useInvio } from "../../../servizi/useInvio";
import { useLettura } from "../../../servizi/useLettura";
import { AREA_GESTIONE } from "../../../sessione/PaginaAmministratore";

// Il codice di accesso (token) con cui il bot si fa riconoscere dal gestionale: si può rifare in caso di furto (cap. 13.1).
export default function Bot() {
  const { t } = useTranslation();
  const { dati, errore, ricarica } = useLettura(() => api.GET("/api/v1/impostazioni/bot"), "bot");
  const invio = useInvio();
  const [token, setToken] = useState<string | null>(null);
  const [chiedi, setChiedi] = useState(false);

  async function genera() {
    const esito = await invio.invia(() => api.POST("/api/v1/impostazioni/bot/token"));
    if (!esito.ok || !esito.data) return;
    setToken(esito.data.token);
    await ricarica();
  }

  const problema = invio.errore ?? errore;
  return (
    <PaginaGestione titolo={t("bot.titolo")} indietro={AREA_GESTIONE}>
      <h1>{t("bot.titolo")}</h1>
      <p>{t("bot.spiega")}</p>
      {problema && <Avviso tipo="errore">{problema}</Avviso>}
      {!dati && !errore && <Caricamento testo={t("comune.caricamento")} />}
      {dati && (
        <section aria-label={t("bot.codice")}>
          <h2>{t("bot.codice")}</h2>
          <p>{dati.creatoIl ? t("bot.creatoIl", { data: dataLeggibile(dati.creatoIl) }) : t("bot.manca")}</p>
          {token && (
            <>
              <Avviso tipo="attenzione">{t("bot.copia")}</Avviso>
              <p className="segreto">{token}</p>
            </>
          )}
          <IonButton fill="outline" disabled={invio.inCorso} onClick={() => (dati.creatoIl ? setChiedi(true) : void genera())}>
            {t(dati.creatoIl ? "bot.rifai" : "bot.crea")}
          </IonButton>
        </section>
      )}
      <IonAlert
        isOpen={chiedi}
        header={t("bot.rifaiTitolo")}
        message={t("bot.rifaiDomanda")}
        buttons={[
          { text: t("comune.annulla"), role: "cancel" },
          { text: t("comune.conferma"), handler: () => void genera() },
        ]}
        onDidDismiss={() => setChiedi(false)}
      />
    </PaginaGestione>
  );
}
