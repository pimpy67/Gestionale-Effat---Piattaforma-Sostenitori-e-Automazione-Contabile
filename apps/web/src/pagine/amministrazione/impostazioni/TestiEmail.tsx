import { IonAlert, IonButton } from "@ionic/react";
import { useId, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Avviso } from "../../../componenti/Avviso";
import { CampoTesto } from "../../../componenti/CampoTesto";
import { Caricamento } from "../../../componenti/Caricamento";
import { PaginaGestione } from "../../../componenti/PaginaGestione";
import { api, type Schemi } from "../../../servizi/api";
import { useInvio } from "../../../servizi/useInvio";
import { useLettura } from "../../../servizi/useLettura";

type Testo = Schemi["TestoEmailRisposta"];
const graffe = (parola: string) => `{{${parola}}}`;

// I testi delle email che partono da sole (FR-IMP-01, FR-RING-01).
export default function TestiEmail() {
  const { t } = useTranslation();
  const { dati, setDati, errore } = useLettura(() => api.GET("/api/v1/impostazioni/email"), "email");
  const [aperto, setAperto] = useState<string | null>(null);
  const [salvata, setSalvata] = useState<string | null>(null);

  function aggiorna(nuovo: Testo) {
    setDati((dati ?? []).map((e) => (e.modello === nuovo.modello ? nuovo : e)));
    setAperto(null);
    setSalvata(nuovo.modello);
  }

  return (
    <PaginaGestione titolo={t("testiEmail.titolo")} indietro="/amministrazione/impostazioni">
      <h1>{t("testiEmail.titolo")}</h1>
      <p>{t("testiEmail.spiega")}</p>
      {errore && <Avviso tipo="errore">{errore}</Avviso>}
      {!dati && !errore && <Caricamento testo={t("comune.caricamento")} />}
      <ul className="righe-carrello" aria-label={t("testiEmail.titolo")}>
        {dati?.map((e) => (
          <li key={e.modello}>
            <div>
              <strong>{e.oggetto}</strong>
              <br />
              <span className="nota">{[e.quando, e.modificato && t("testiEmail.modificato")].filter(Boolean).join(" · ")}</span>
              {salvata === e.modello && <Avviso tipo="successo">{t("testiEmail.salvato")}</Avviso>}
              {aperto === e.modello && <FormTesto email={e} salvato={aggiorna} chiudi={() => setAperto(null)} />}
            </div>
            {aperto !== e.modello && (
              <IonButton size="small" fill="outline" aria-label={t("testiEmail.apriDi", { oggetto: e.oggetto })} onClick={() => { setAperto(e.modello); setSalvata(null); }}>
                {t("testiEmail.apri")}
              </IonButton>
            )}
          </li>
        ))}
      </ul>
    </PaginaGestione>
  );
}

function FormTesto({ email, salvato, chiudi }: { email: Testo; salvato: (nuovo: Testo) => void; chiudi: () => void }) {
  const { t } = useTranslation();
  const id = useId();
  const invio = useInvio();
  const [oggetto, setOggetto] = useState(email.oggetto);
  const [testo, setTesto] = useState(email.testo);
  const [chiedi, setChiedi] = useState(false);
  const params = { path: { modello: email.modello } };

  async function salva(evento: FormEvent) {
    evento.preventDefault();
    const esito = await invio.invia(() => api.PATCH("/api/v1/impostazioni/email/{modello}", { params, body: { oggetto, testo } }));
    if (esito.ok && esito.data) salvato(esito.data);
  }
  async function ripristina() {
    const esito = await invio.invia(() => api.DELETE("/api/v1/impostazioni/email/{modello}", { params }));
    if (esito.ok && esito.data) salvato(esito.data);
  }

  return (
    <form className="pagina-modulo" onSubmit={(e) => void salva(e)} noValidate aria-label={email.oggetto}>
      <CampoTesto etichetta={t("testiEmail.oggetto")} valore={oggetto} cambia={setOggetto} name="oggetto" maxlength={150} errore={invio.campi.oggetto} />
      <div className="campo-file">
        <label htmlFor={id}>{t("testiEmail.testo")}</label>
        <textarea id={id} rows={16} maxLength={5000} value={testo} onChange={(e) => setTesto(e.target.value)} aria-invalid={invio.campi.testo !== undefined} aria-describedby={`${id}-aiuto`} />
        {invio.campi.testo && <p className="errore-campo">{invio.campi.testo}</p>}
      </div>
      <p id={`${id}-aiuto`} className="nota">
        {email.parole.length > 0 && t("testiEmail.parole", { parole: email.parole.map(graffe).join(", "), interpolation: { escapeValue: false } })}
        {email.obbligatorie.length > 0 && ` ${t("testiEmail.obbligatorie", { parole: email.obbligatorie.map(graffe).join(", ") })}`}
      </p>
      {invio.errore && <Avviso tipo="errore">{invio.errore}</Avviso>}
      <IonButton type="submit" size="small" disabled={invio.inCorso}>
        {t("testiEmail.salva")}
      </IonButton>
      {email.modificato && (
        <IonButton size="small" fill="outline" disabled={invio.inCorso} onClick={() => setChiedi(true)}>
          {t("testiEmail.ripristina")}
        </IonButton>
      )}
      <IonButton size="small" fill="clear" onClick={chiudi}>
        {t("comune.annulla")}
      </IonButton>
      <IonAlert
        isOpen={chiedi}
        header={t("testiEmail.ripristina")}
        message={t("testiEmail.ripristinaDomanda")}
        buttons={[
          { text: t("comune.annulla"), role: "cancel" },
          { text: t("comune.conferma"), handler: () => void ripristina() },
        ]}
        onDidDismiss={() => setChiedi(false)}
      />
    </form>
  );
}
