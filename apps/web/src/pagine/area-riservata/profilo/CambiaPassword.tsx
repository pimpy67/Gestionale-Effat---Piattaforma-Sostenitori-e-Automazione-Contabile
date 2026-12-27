import { useState } from "react";
import { useTranslation } from "react-i18next";
import { CampoTesto } from "../../../componenti/CampoTesto";
import { api } from "../../../servizi/api";
import { impostaSessione } from "../../../servizi/sessione";
import { useInvio } from "../../../servizi/useInvio";
import { ModuloProfilo } from "./ModuloProfilo";

// Cambiare la password chiude le sessioni sugli altri dispositivi; qui si resta dentro (FR-SEC-01).
export function CambiaPassword() {
  const { t } = useTranslation();
  const invio = useInvio();
  const [attuale, setAttuale] = useState("");
  const [nuova, setNuova] = useState("");
  const [fatto, setFatto] = useState(false);

  async function salva() {
    setFatto(false);
    const esito = await invio.invia(() => api.PATCH("/api/v1/me/password", { body: { passwordAttuale: attuale, nuovaPassword: nuova } }));
    if (!esito.ok || !esito.data) return;
    impostaSessione(esito.data);
    setFatto(true);
    setAttuale("");
    setNuova("");
  }

  return (
    <ModuloProfilo titolo={t("profilo.password.titolo")} salva={t("profilo.password.salva")} fatto={fatto ? t("profilo.password.fatto") : null} {...invio} invia={() => void salva()}>
      <CampoTesto etichetta={t("profilo.password.attuale")} valore={attuale} cambia={setAttuale} name="passwordAttuale" type="password" autocomplete="current-password" errore={invio.campi.passwordAttuale} />
      <CampoTesto etichetta={t("campi.nuovaPassword")} valore={nuova} cambia={setNuova} name="nuovaPassword" type="password" autocomplete="new-password" aiuto={t("campi.regolaPassword")} errore={invio.campi.nuovaPassword} />
    </ModuloProfilo>
  );
}
