import { IonButton } from "@ionic/react";
import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Avviso } from "../../componenti/Avviso";
import { CampoTesto } from "../../componenti/CampoTesto";
import { api } from "../../servizi/api";
import { useInvio } from "../../servizi/useInvio";

// "Segnala un errore": arriva all'amministratore (SOS-08 AC-03).
export function Segnala({ donazioneId }: { donazioneId: string }) {
  const { t } = useTranslation();
  const invio = useInvio();
  const [aperto, setAperto] = useState(false);
  const [testo, setTesto] = useState("");
  const [fatto, setFatto] = useState(false);

  async function invia(evento: FormEvent) {
    evento.preventDefault();
    const esito = await invio.invia(() => api.POST("/api/v1/me/segnalazioni", { body: { testo, donazioneId } }));
    if (!esito.ok) return;
    setTesto("");
    setAperto(false);
    setFatto(true);
  }

  return (
    <>
      {fatto && <Avviso tipo="successo">{t("donazioni.segnala.fatto")}</Avviso>}
      <IonButton fill="clear" aria-expanded={aperto} onClick={() => setAperto((a) => !a)}>
        {t("donazioni.segnala.titolo")}
      </IonButton>
      {aperto && (
        <form className="pagina-modulo" onSubmit={(e) => void invia(e)} noValidate aria-label={t("donazioni.segnala.titolo")}>
          <CampoTesto etichetta={t("donazioni.segnala.testo")} valore={testo} cambia={setTesto} name="testo" maxlength={1000} errore={invio.campi.testo} />
          {invio.errore && <Avviso tipo="errore">{invio.errore}</Avviso>}
          <IonButton type="submit" size="small" disabled={invio.inCorso || !testo.trim()}>
            {t("donazioni.segnala.invia")}
          </IonButton>
        </form>
      )}
    </>
  );
}
