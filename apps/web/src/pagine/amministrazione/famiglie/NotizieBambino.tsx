import { IonButton } from "@ionic/react";
import { useCallback, useEffect, useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { Avviso } from "../../../componenti/Avviso";
import { api, type Schemi } from "../../../servizi/api";
import { useInvio } from "../../../servizi/useInvio";

type Notizia = Schemi["ContenutoRisposta"];

// Notizie della referente per un bambino (PRD cap. 13, AC-04): sempre riservate al padrino.
// Il testo non deve contenere informazioni sanitarie: quelle vanno nel campo riservato.
export function NotizieBambino({ codice }: { codice: string }) {
  const { t } = useTranslation();
  const lettura = useInvio();
  const scrittura = useInvio();
  const [notizie, setNotizie] = useState<Notizia[]>([]);
  const [testo, setTesto] = useState("");
  const [messaggio, setMessaggio] = useState<string | null>(null);
  const idTesto = useId();
  const { invia: leggi } = lettura;

  const carica = useCallback(async () => {
    const esito = await leggi(() =>
      api.GET("/api/v1/bambini/{codice}/contenuti", { params: { path: { codice }, query: { tipo: "notizia" } } }),
    );
    if (esito.ok && esito.data) setNotizie(esito.data.items ?? []);
  }, [codice, leggi]);

  useEffect(() => {
    void carica();
  }, [carica]);

  async function scrivi() {
    const pulito = testo.trim();
    if (!pulito) return;
    setMessaggio(null);
    const esito = await scrittura.invia(() =>
      api.POST("/api/v1/bambini/{codice}/notizie", { params: { path: { codice } }, body: { testo: pulito } }),
    );
    if (esito.ok) {
      setTesto("");
      setMessaggio(t("famiglie.notizie.salvata"));
      await carica();
    }
  }

  return (
    <section aria-labelledby={`notizie-${codice}`}>
      <h3 id={`notizie-${codice}`}>{t("famiglie.notizie.titolo")}</h3>
      {lettura.errore && <Avviso tipo="errore">{lettura.errore}</Avviso>}
      {messaggio && <Avviso tipo="successo">{messaggio}</Avviso>}
      {scrittura.errore && <Avviso tipo="errore">{scrittura.errore}</Avviso>}

      {notizie.length === 0 ? (
        <p>{t("famiglie.notizie.nessuna")}</p>
      ) : (
        <ul className="notizie-bambino">
          {notizie.map((n) => (
            <li key={n.id}>
              <p>{n.testo}</p>
              <small>{new Date(n.creatoIl).toLocaleDateString("it-IT", { dateStyle: "long" })}</small>
            </li>
          ))}
        </ul>
      )}

      <div className="campo-file">
        <label htmlFor={idTesto}>{t("famiglie.notizie.testo")}</label>
        <textarea id={idTesto} rows={4} maxLength={2000} value={testo} onChange={(e) => setTesto(e.target.value)} />
      </div>
      <p className="nota">{t("famiglie.notizie.avviso")}</p>
      <IonButton size="small" onClick={() => void scrivi()} disabled={!testo.trim() || scrittura.inCorso}>
        {t("famiglie.notizie.salva")}
      </IonButton>
    </section>
  );
}
