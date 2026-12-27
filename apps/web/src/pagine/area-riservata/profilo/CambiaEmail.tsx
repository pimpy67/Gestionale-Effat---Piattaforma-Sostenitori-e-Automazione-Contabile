import { useState } from "react";
import { useTranslation } from "react-i18next";
import { CampoTesto } from "../../../componenti/CampoTesto";
import { api } from "../../../servizi/api";
import { useInvio } from "../../../servizi/useInvio";
import { ModuloProfilo } from "./ModuloProfilo";

// La nuova email vale solo dopo la conferma dal link; alla vecchia arriva un avviso (FR-SEC-02).
export function CambiaEmail({ attuale }: { attuale: string }) {
  const { t } = useTranslation();
  const invio = useInvio();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fatto, setFatto] = useState<string | null>(null);

  async function chiedi() {
    setFatto(null);
    const esito = await invio.invia(() => api.POST("/api/v1/me/email", { body: { email, password } }));
    if (!esito.ok) return;
    setFatto(esito.data?.messaggio ?? null);
    setEmail("");
    setPassword("");
  }

  return (
    <ModuloProfilo titolo={t("profilo.email.titolo")} salva={t("profilo.email.salva")} fatto={fatto} {...invio} invia={() => void chiedi()}>
      <p>{t("profilo.email.attuale", { email: attuale })}</p>
      <CampoTesto etichetta={t("profilo.email.nuova")} valore={email} cambia={setEmail} name="nuovaEmail" type="email" autocomplete="email" errore={invio.campi.email} />
      <CampoTesto etichetta={t("profilo.email.password")} valore={password} cambia={setPassword} name="passwordEmail" type="password" autocomplete="current-password" errore={invio.campi.password} />
    </ModuloProfilo>
  );
}
