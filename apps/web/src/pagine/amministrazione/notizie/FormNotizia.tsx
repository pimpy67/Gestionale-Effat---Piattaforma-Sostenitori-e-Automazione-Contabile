import { IonButton } from "@ionic/react";
import { useId, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Avviso } from "../../../componenti/Avviso";
import { CampoTesto } from "../../../componenti/CampoTesto";
import type { Schemi } from "../../../servizi/api";
import type { useInvio } from "../../../servizi/useInvio";

export type DatiNotizia = Required<Schemi["CreaNotiziaDto"]>;

interface Proprieta {
  titolo: string;
  testoSalva: string;
  notizia?: Schemi["NotiziaRisposta"];
  invio: ReturnType<typeof useInvio>;
  salva: (dati: DatiNotizia) => void;
}

export function FormNotizia({ titolo: nomeModulo, testoSalva, notizia, invio, salva }: Proprieta) {
  const { t } = useTranslation();
  const id = useId();
  const [titolo, setTitolo] = useState(notizia?.titolo ?? "");
  const [testo, setTesto] = useState(notizia?.testo ?? "");
  const [link, setLink] = useState(notizia?.link ?? "");
  const [fineIl, setFineIl] = useState(notizia?.fineIl ?? "");

  function invia(evento: FormEvent) {
    evento.preventDefault();
    salva({ titolo, testo, link: link.trim() || null, fineIl: fineIl || null });
  }

  return (
    <form className="pagina-modulo" onSubmit={invia} noValidate aria-label={nomeModulo}>
      <CampoTesto etichetta={t("notizie.campoTitolo")} valore={titolo} cambia={setTitolo} errore={invio.campi.titolo} name="titolo" maxlength={150} />
      <div className="campo-file">
        <label htmlFor={id}>{t("notizie.testo")}</label>
        <textarea id={id} rows={5} maxLength={2000} value={testo} onChange={(e) => setTesto(e.target.value)} />
        {invio.campi.testo && <p className="errore-campo">{invio.campi.testo}</p>}
      </div>
      <CampoTesto etichetta={t("notizie.link")} aiuto={t("notizie.linkAiuto")} valore={link} cambia={setLink} errore={invio.campi.link} name="link" type="url" />
      <CampoTesto etichetta={t("notizie.fine")} aiuto={t("notizie.fineAiuto")} valore={fineIl} cambia={setFineIl} errore={invio.campi.fineIl} name="fineIl" type="date" />
      {invio.errore && <Avviso tipo="errore">{invio.errore}</Avviso>}
      <IonButton type="submit" disabled={invio.inCorso}>
        {testoSalva}
      </IonButton>
    </form>
  );
}
