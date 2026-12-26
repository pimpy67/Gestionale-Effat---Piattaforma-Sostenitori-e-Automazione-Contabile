import { IonButton } from "@ionic/react";
import { useState, type FormEvent, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Avviso } from "../../../componenti/Avviso";
import { CampoTesto } from "../../../componenti/CampoTesto";
import type { Schemi } from "../../../servizi/api";
import type { useInvio } from "../../../servizi/useInvio";

export type DatiFamiglia = Schemi["CreaFamigliaDto"];

interface Proprieta {
  titolo: string;
  iniziale?: DatiFamiglia; // assente = famiglia nuova
  invio: Pick<ReturnType<typeof useInvio>, "inCorso" | "errore" | "campi">;
  testoSalva: string;
  salva: (dati: DatiFamiglia) => void;
  children?: ReactNode; // altri pulsanti, dopo quello di salvataggio
}

// I dati di una famiglia (AMM-02), usati sia per crearla sia per modificarla.
export function FormFamiglia({ titolo, iniziale, invio, testoSalva, salva, children }: Proprieta) {
  const { t } = useTranslation();
  const [genitore, setGenitore] = useState(iniziale?.genitoreTutore ?? "");
  const [villaggio, setVillaggio] = useState(iniziale?.villaggio ?? "");
  const [distretto, setDistretto] = useState(iniziale?.distretto ?? "");

  function invia(evento: FormEvent) {
    evento.preventDefault();
    salva({ genitoreTutore: genitore.trim(), villaggio: villaggio.trim(), distretto: distretto.trim() });
  }

  return (
    <form className="pagina-modulo" onSubmit={invia} noValidate aria-label={titolo}>
      <CampoTesto etichetta={t("famiglie.genitore")} valore={genitore} cambia={setGenitore} name="genitoreTutore" maxlength={150} errore={invio.campi.genitoreTutore} />
      <CampoTesto etichetta={t("famiglie.villaggio")} valore={villaggio} cambia={setVillaggio} name="villaggio" maxlength={100} errore={invio.campi.villaggio} />
      <CampoTesto etichetta={t("famiglie.distretto")} valore={distretto} cambia={setDistretto} name="distretto" maxlength={100} errore={invio.campi.distretto} />
      {invio.errore && <Avviso tipo="errore">{invio.errore}</Avviso>}
      <IonButton type="submit" disabled={invio.inCorso}>
        {testoSalva}
      </IonButton>
      {children}
    </form>
  );
}
