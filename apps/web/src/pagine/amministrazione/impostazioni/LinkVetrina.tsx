import { IonButton } from "@ionic/react";
import { useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { Avviso } from "../../../componenti/Avviso";
import { api } from "../../../servizi/api";
import { useInvio } from "../../../servizi/useInvio";
import { useLettura } from "../../../servizi/useLettura";

const ROTTA = "/api/v1/impostazioni/link-vetrina";

// Il link diretto alla vetrina, senza email: si crea, si copia e si spegne (FR-REG-08, AMM-08).
export function LinkVetrina() {
  const { t } = useTranslation();
  const id = useId();
  const { dati, setDati, errore } = useLettura(() => api.GET(ROTTA), "link-vetrina");
  const invio = useInvio();
  const [indirizzo, setIndirizzo] = useState<string | null>(null); // arriva solo alla creazione
  const [messaggio, setMessaggio] = useState<"copiato" | "spento" | null>(null);

  async function crea() {
    setMessaggio(null);
    const esito = await invio.invia(() => api.POST(ROTTA));
    if (!esito.ok || !esito.data) return;
    setDati({ scadeIl: esito.data.scadeIl });
    setIndirizzo(esito.data.indirizzo);
  }

  async function spegni() {
    setMessaggio(null);
    const esito = await invio.invia(() => api.DELETE(ROTTA));
    if (!esito.ok) return;
    setDati({ scadeIl: null });
    setIndirizzo(null);
    setMessaggio("spento");
  }

  async function copia() {
    try {
      await navigator.clipboard.writeText(indirizzo!);
      setMessaggio("copiato");
    } catch {
      setMessaggio(null); // l'indirizzo resta selezionabile a mano
    }
  }

  return (
    <section className="pagina-modulo" aria-labelledby={id}>
      <h2 id={id}>{t("impostazioni.link.titolo")}</h2>
      <p className="nota">{t("impostazioni.link.spiega")}</p>
      {(errore ?? invio.errore) && <Avviso tipo="errore">{errore ?? invio.errore}</Avviso>}
      {dati && (
        <p>
          {dati.scadeIl
            ? t("impostazioni.link.attivo", { data: new Date(dati.scadeIl).toLocaleDateString("it-IT", { dateStyle: "long" }) })
            : t("impostazioni.link.nessuno")}{" "}
          {dati.scadeIl && t("impostazioni.link.sostituisce")}
        </p>
      )}
      {indirizzo && (
        <div className="campo-file">
          <label htmlFor={`${id}-link`}>{t("impostazioni.link.indirizzo")}</label>
          <textarea id={`${id}-link`} rows={3} readOnly value={indirizzo} onFocus={(e) => e.target.select()} aria-describedby={`${id}-aiuto`} />
          <p id={`${id}-aiuto`} className="nota">
            {t("impostazioni.link.soloAdesso")}
          </p>
        </div>
      )}
      {messaggio && <Avviso tipo="successo">{t(`impostazioni.link.${messaggio}`)}</Avviso>}
      {dati && (
        <div>
          {indirizzo && <IonButton onClick={() => void copia()}>{t("impostazioni.link.copia")}</IonButton>}
          <IonButton fill={indirizzo ? "outline" : "solid"} disabled={invio.inCorso} onClick={() => void crea()}>
            {t(dati.scadeIl ? "impostazioni.link.nuovo" : "impostazioni.link.crea")}
          </IonButton>
          {dati.scadeIl && (
            <IonButton fill="outline" disabled={invio.inCorso} onClick={() => void spegni()}>
              {t("impostazioni.link.spegni")}
            </IonButton>
          )}
        </div>
      )}
    </section>
  );
}
