import { IonButton, IonCheckbox } from "@ionic/react";
import { useImperativeHandle, useState, type FormEvent, type Ref } from "react";
import { useTranslation } from "react-i18next";
import { Avviso } from "../../componenti/Avviso";
import { CampoTesto } from "../../componenti/CampoTesto";
import { api, type Schemi } from "../../servizi/api";
import { useInvio } from "../../servizi/useInvio";

type Dati = Schemi["DatiFiscaliRisposta"];
export interface ModuloFiscale {
  salvaSeServe: () => Promise<boolean>; // falso se i dati scritti non sono validi
}

// I dati per la certificazione (SOS-02): facoltativi, con la spiegazione di cosa si perde senza.
// Il codice fiscale si può cambiare: vale per le donazioni nuove (FR-SEC-02).
export function DatiFiscali({ dati, salvati, ref }: { dati: Dati; salvati: (dati: Dati) => void; ref?: Ref<ModuloFiscale> }) {
  const { t } = useTranslation();
  const invio = useInvio();
  const [codiceFiscale, setCodiceFiscale] = useState(dati.codiceFiscale ?? "");
  const [telefono, setTelefono] = useState(dati.telefono ?? "");
  const [altro, setAltro] = useState(dati.aventeDiritto !== null);
  const [nome, setNome] = useState(dati.aventeDiritto?.nome ?? "");
  const [cognome, setCognome] = useState(dati.aventeDiritto?.cognome ?? "");
  const [cfAltro, setCfAltro] = useState(dati.aventeDiritto?.codiceFiscale ?? "");
  const [opposizione, setOpposizione] = useState(dati.opposizioneAgenziaEntrate);
  const [fatto, setFatto] = useState(false);

  const body = {
    ...(codiceFiscale.trim() && codiceFiscale.trim() !== dati.codiceFiscale ? { codiceFiscale } : {}),
    telefono: telefono.trim() || null,
    aventeDiritto: altro ? { nome, cognome, codiceFiscale: cfAltro } : null,
    opposizioneAgenziaEntrate: opposizione,
  };
  const prima = dati.aventeDiritto;
  const daSalvare =
    "codiceFiscale" in body ||
    body.telefono !== dati.telefono ||
    opposizione !== dati.opposizioneAgenziaEntrate ||
    altro !== (prima !== null) ||
    (altro && (nome !== prima?.nome || cognome !== prima.cognome || cfAltro !== prima.codiceFiscale));

  async function salva(): Promise<boolean> {
    setFatto(false);
    const esito = await invio.invia(() => api.PATCH("/api/v1/me/dati-fiscali", { body }));
    if (!esito.ok || !esito.data) return false;
    setFatto(true);
    setCodiceFiscale(esito.data.codiceFiscale ?? ""); // come l'ha salvato il server
    salvati(esito.data);
    return true;
  }

  // Chi paga senza toccare "Salva i dati" non deve perdere il codice fiscale che ha scritto.
  useImperativeHandle(ref, () => ({ salvaSeServe: () => (daSalvare ? salva() : Promise.resolve(true)) }));

  function invia(evento: FormEvent) {
    evento.preventDefault();
    void salva();
  }

  return (
    <form className="pagina-modulo" onSubmit={invia} noValidate aria-label={t("dona.dati.titolo")}>
      <h2>{t("dona.dati.titolo")}</h2>
      <p>{t("dona.dati.perche")}</p>
      <CampoTesto etichetta={t("dona.dati.codiceFiscale")} valore={codiceFiscale} cambia={setCodiceFiscale} name="codiceFiscale" maxlength={20} aiuto={t(dati.codiceFiscale ? "dona.dati.siCambia" : "dona.dati.facoltativo")} errore={invio.campi.codiceFiscale} />
      <CampoTesto etichetta={t("dona.dati.telefono")} valore={telefono} cambia={setTelefono} name="telefono" type="tel" autocomplete="tel" aiuto={t("dona.dati.facoltativo")} errore={invio.campi.telefono} />
      <IonCheckbox className="casella-modulo" labelPlacement="end" justify="start" checked={altro} onIonChange={(e) => setAltro(e.detail.checked)}>
        {t("dona.dati.altro")}
      </IonCheckbox>
      {altro && (
        <>
          <CampoTesto etichetta={t("dona.dati.nomeAltro")} valore={nome} cambia={setNome} name="nomeAltro" errore={invio.campi["aventeDiritto.nome"]} />
          <CampoTesto etichetta={t("dona.dati.cognomeAltro")} valore={cognome} cambia={setCognome} name="cognomeAltro" errore={invio.campi["aventeDiritto.cognome"]} />
          <CampoTesto etichetta={t("dona.dati.cfAltro")} valore={cfAltro} cambia={setCfAltro} name="cfAltro" maxlength={20} errore={invio.campi["aventeDiritto.codiceFiscale"]} />
        </>
      )}
      <IonCheckbox className="casella-modulo" labelPlacement="end" justify="start" checked={opposizione} onIonChange={(e) => setOpposizione(e.detail.checked)}>
        {t("dona.dati.opposizione")}
      </IonCheckbox>
      {invio.errore && <Avviso tipo="errore">{invio.errore}</Avviso>}
      {fatto && <Avviso tipo="successo">{t("dona.dati.salvati")}</Avviso>}
      <IonButton type="submit" fill="outline" disabled={invio.inCorso}>
        {t("dona.dati.salva")}
      </IonButton>
    </form>
  );
}
