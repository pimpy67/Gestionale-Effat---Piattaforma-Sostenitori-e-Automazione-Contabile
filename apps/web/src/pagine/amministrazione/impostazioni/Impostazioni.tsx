import { IonButton, IonCheckbox } from "@ionic/react";
import { useId, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Avviso } from "../../../componenti/Avviso";
import { CampoTesto } from "../../../componenti/CampoTesto";
import { Caricamento } from "../../../componenti/Caricamento";
import { PaginaGestione } from "../../../componenti/PaginaGestione";
import { api, type Schemi } from "../../../servizi/api";
import { useInvio } from "../../../servizi/useInvio";
import { LinkVetrina } from "./LinkVetrina";
import { useLettura } from "../../../servizi/useLettura";
import { AREA_GESTIONE } from "../../../sessione/PaginaAmministratore";

type Impostazione = Schemi["ImpostazioneRisposta"];

// L'API usa "MM-GG", la pagina "GG/MM". Un testo che non è un giorno passa com'è: lo rifiuta l'API, con la spiegazione.
const comeGiorno = (valore: string) => valore.split("-").reverse().join("/");
function daGiorno(scritto: string): string {
  const [, giorno, mese] = /^\s*(\d{1,2})\s*[/.-]\s*(\d{1,2})\s*$/.exec(scritto) ?? [];
  return giorno && mese ? `${mese.padStart(2, "0")}-${giorno.padStart(2, "0")}` : scritto.trim();
}

// Giorni, scadenze, visibilità dei dati e avvisi (AMM-08, FR-IMP-01).
export default function Impostazioni() {
  const { t } = useTranslation();
  const { dati, setDati, errore } = useLettura(() => api.GET("/api/v1/impostazioni"), "impostazioni");
  const invio = useInvio();
  const [scritti, setScritti] = useState<Record<string, string>>({}); // solo i campi toccati
  const [fatto, setFatto] = useState(false);

  const cambia = (chiave: string, valore: string) => {
    setScritti((prima) => ({ ...prima, [chiave]: valore }));
    setFatto(false);
  };

  async function salva(evento: FormEvent) {
    evento.preventDefault();
    const valori = (dati ?? []).flatMap((i) => {
      const scritto = scritti[i.chiave];
      if (scritto === undefined) return [];
      const valore = i.tipo === "giorno" ? daGiorno(scritto) : scritto.trim();
      return valore === i.valore ? [] : [{ chiave: i.chiave, valore }];
    });
    if (valori.length) {
      const esito = await invio.invia(() => api.PATCH("/api/v1/impostazioni", { body: { valori } }));
      if (!esito.ok || !esito.data) return;
      setDati(esito.data);
    }
    setScritti({});
    setFatto(true);
  }

  const gruppi = [...new Set(dati?.map((i) => i.gruppo))];
  return (
    <PaginaGestione titolo={t("impostazioni.titolo")} indietro={AREA_GESTIONE}>
      <h1>{t("impostazioni.titolo")}</h1>
      <p>{t("impostazioni.spiega")}</p>
      <IonButton fill="outline" routerLink="/amministrazione/impostazioni/email">
        {t("testiEmail.titolo")}
      </IonButton>
      {errore && <Avviso tipo="errore">{errore}</Avviso>}
      {!dati && !errore && <Caricamento testo={t("comune.caricamento")} />}
      {dati && <LinkVetrina />}
      {dati && (
        <form className="pagina-modulo" onSubmit={(e) => void salva(e)} noValidate aria-label={t("impostazioni.titolo")}>
          {gruppi.map((gruppo) => (
            <section key={gruppo} aria-label={t(`impostazioni.gruppi.${gruppo}`)}>
              <h2>{t(`impostazioni.gruppi.${gruppo}`)}</h2>
              {t(`impostazioni.note.${gruppo}`, { defaultValue: "" }) && <p className="nota">{t(`impostazioni.note.${gruppo}`)}</p>}
              {dati
                .filter((i) => i.gruppo === gruppo)
                .map((i) => (
                  <Campo key={i.chiave} impostazione={i} valore={scritti[i.chiave] ?? (i.tipo === "giorno" ? comeGiorno(i.valore) : i.valore)} cambia={(v) => cambia(i.chiave, v)} errore={invio.campi[i.chiave]} />
                ))}
            </section>
          ))}
          {invio.errore && <Avviso tipo="errore">{invio.errore}</Avviso>}
          {fatto && <Avviso tipo="successo">{t("impostazioni.salvate")}</Avviso>}
          <IonButton type="submit" disabled={invio.inCorso}>
            {t("impostazioni.salva")}
          </IonButton>
        </form>
      )}
    </PaginaGestione>
  );
}

function Campo({ impostazione: i, valore, cambia, errore }: { impostazione: Impostazione; valore: string; cambia: (valore: string) => void; errore?: string }) {
  const { t } = useTranslation();
  const id = useId();
  const nome = t(`impostazioni.voci.${i.chiave.replace(".", "_")}`);
  if (i.tipo === "si_no") {
    return (
      <IonCheckbox className="casella-modulo" labelPlacement="end" justify="start" checked={valore === "si"} onIonChange={(e) => cambia(e.detail.checked ? "si" : "no")}>
        {nome}
      </IonCheckbox>
    );
  }
  if (i.tipo === "elenco_email") {
    return (
      <div className="campo-file">
        <label htmlFor={id}>{nome}</label>
        <textarea id={id} rows={4} value={valore} onChange={(e) => cambia(e.target.value)} autoCapitalize="none" spellCheck={false} aria-describedby={`${id}-aiuto`} aria-invalid={Boolean(errore)} />
        <p id={`${id}-aiuto`} className={errore ? "errore-campo" : "nota"}>
          {errore ?? t("impostazioni.aiutoEmail")}
        </p>
      </div>
    );
  }
  if (i.tipo === "scelta") {
    return (
      <div className="campo-file">
        <label htmlFor={id}>{nome}</label>
        <select id={id} value={valore} onChange={(e) => cambia(e.target.value)}>
          {i.scelte.map((s) => (
            <option key={s} value={s}>
              {t(`impostazioni.scelte.${s}`)}
            </option>
          ))}
        </select>
      </div>
    );
  }
  const iniziale = i.tipo === "giorno" ? comeGiorno(i.predefinito) : i.predefinito;
  return <CampoTesto etichetta={nome} valore={valore} cambia={cambia} name={i.chiave} inputmode={i.tipo === "numero" ? "numeric" : "text"} maxlength={10} aiuto={t(i.tipo === "giorno" ? "impostazioni.aiutoGiorno" : "impostazioni.aiutoNumero", { iniziale, minimo: i.minimo, massimo: i.massimo })} errore={errore} />;
}
