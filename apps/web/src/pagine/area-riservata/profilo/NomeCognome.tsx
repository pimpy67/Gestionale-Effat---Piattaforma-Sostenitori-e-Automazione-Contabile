import { useState } from "react";
import { useTranslation } from "react-i18next";
import { CampoTesto } from "../../../componenti/CampoTesto";
import { api } from "../../../servizi/api";
import { useInvio } from "../../../servizi/useInvio";
import { type Profilo, useSessione } from "../../../sessione/ContestoSessione";
import { ModuloProfilo } from "./ModuloProfilo";

export function NomeCognome({ profilo }: { profilo: Profilo }) {
  const { t } = useTranslation();
  const { aggiornaProfilo } = useSessione();
  const invio = useInvio();
  const [nome, setNome] = useState(profilo.nome ?? "");
  const [cognome, setCognome] = useState(profilo.cognome ?? "");
  const [fatto, setFatto] = useState(false);

  async function salva() {
    setFatto(false);
    const esito = await invio.invia(() => api.PATCH("/api/v1/me", { body: { nome, cognome } }));
    if (!esito.ok) return;
    setFatto(true);
    void aggiornaProfilo();
  }

  return (
    <ModuloProfilo titolo={t("profilo.dati.titolo")} salva={t("profilo.dati.salva")} fatto={fatto ? t("profilo.dati.salvati") : null} {...invio} invia={() => void salva()}>
      <CampoTesto etichetta={t("campi.nome")} valore={nome} cambia={setNome} name="nome" autocomplete="given-name" errore={invio.campi.nome} />
      <CampoTesto etichetta={t("campi.cognome")} valore={cognome} cambia={setCognome} name="cognome" autocomplete="family-name" errore={invio.campi.cognome} />
    </ModuloProfilo>
  );
}
