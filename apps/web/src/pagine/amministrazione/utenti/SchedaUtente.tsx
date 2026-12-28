import { IonAlert, IonButton, IonCheckbox } from "@ionic/react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useParams } from "react-router-dom";
import { Avviso } from "../../../componenti/Avviso";
import { Caricamento } from "../../../componenti/Caricamento";
import { PaginaGestione } from "../../../componenti/PaginaGestione";
import { api } from "../../../servizi/api";
import { useInvio, type RispostaApi } from "../../../servizi/useInvio";
import { useSessione } from "../../../sessione/ContestoSessione";
import {
  alterna,
  AZIONI,
  confermaNecessaria,
  daInviare,
  RUOLI_ASSEGNABILI,
  scelteDi,
  sonoUguali,
  type Conferma,
  type Scelte,
  type Utente,
} from "./permessi";

const ELENCO = "/amministrazione/utenti";
type Domanda = Conferma | "disattiva" | "disattivaSe" | "scollegaTelegram";

const quando = (data: string) => new Date(data).toLocaleString("it-IT", { dateStyle: "long", timeStyle: "short" });

// Scheda di un utente (AMM-08): ruoli, azioni abilitate al volontario (FR-RUO-01) e account
// attivo o disattivato (FR-REG-02). L'API registra ogni modifica: chi, quando, prima e dopo (AC-05).
export default function SchedaUtente() {
  const { id = "" } = useParams();
  const { t } = useTranslation();
  const { stato, aggiornaProfilo } = useSessione();
  const lettura = useInvio();
  const modifica = useInvio();
  const [utente, setUtente] = useState<Utente | null>(null);
  const [scelte, setScelte] = useState<Scelte>({ ruoli: [], permessi: [] });
  const [domanda, setDomanda] = useState<Domanda | null>(null);
  const [fatto, setFatto] = useState<string | null>(null);

  const { invia: leggi } = lettura;
  useEffect(() => {
    let attuale = true;
    setUtente(null);
    void leggi(() => api.GET("/api/v1/utenti/{id}", { params: { path: { id } } })).then((esito) => {
      if (!attuale || !esito.ok || !esito.data) return;
      setUtente(esito.data);
      setScelte(scelteDi(esito.data));
    });
    return () => {
      attuale = false;
    };
  }, [id, leggi]);

  if (!utente) {
    return (
      <PaginaGestione titolo={t("utenti.scheda")} indietro={ELENCO}>
        {lettura.errore ? <Avviso tipo="errore">{lettura.errore}</Avviso> : <Caricamento testo={t("comune.caricamento")} />}
      </PaginaGestione>
    );
  }

  const seStesso = stato.fase === "autenticato" && stato.profilo.id === utente.id;
  const iniziali = scelteDi(utente);
  const cambiato = !sonoUguali(iniziali, scelte);
  const nome = `${utente.nome} ${utente.cognome}`;
  const automatici = utente.ruoli.filter((r) => !(RUOLI_ASSEGNABILI as readonly string[]).includes(r));

  async function esegui(chiamata: () => Promise<RispostaApi<Utente>>, messaggio: string) {
    setFatto(null);
    const esito = await modifica.invia(chiamata);
    if (!esito.ok || !esito.data) return;
    setUtente(esito.data);
    setScelte(scelteDi(esito.data));
    setFatto(messaggio);
    if (seStesso) await aggiornaProfilo(); // ho cambiato i miei ruoli: il menu deve seguirli
  }

  const percorso = { params: { path: { id } } };
  const salva = () => esegui(() => api.PATCH("/api/v1/utenti/{id}", { ...percorso, body: daInviare(scelte) }), t("utenti.salvato"));
  const disattiva = () => esegui(() => api.POST("/api/v1/utenti/{id}/disattivazione", percorso), t("utenti.disattivato"));
  const riattiva = () => esegui(() => api.POST("/api/v1/utenti/{id}/riattivazione", percorso), t("utenti.riattivato"));

  async function scollegaTelegram() {
    setFatto(null);
    const esito = await modifica.invia(() => api.DELETE("/api/v1/utenti/{id}/telegram", percorso));
    if (!esito.ok) return;
    setUtente((u) => u && { ...u, telegramCollegato: false });
    setFatto(t("utenti.telegramScollegato"));
    if (seStesso) await aggiornaProfilo();
  }

  function chiediESalva() {
    const conferma = confermaNecessaria(iniziali, scelte, seStesso);
    if (conferma) setDomanda(conferma);
    else void salva();
  }

  function cambia(nuove: Partial<Scelte>) {
    setFatto(null);
    setScelte((attuali) => ({ ...attuali, ...nuove }));
  }

  return (
    <PaginaGestione titolo={t("utenti.scheda")} indietro={ELENCO}>
      <h1>{nome}</h1>
      <dl className="dati">
        <dt>{t("campi.email")}</dt>
        <dd>
          {utente.email} {!utente.emailConfermata && `(${t("utenti.emailDaConfermare")})`}
        </dd>
        <dt>{t("utenti.stato")}</dt>
        <dd>{t(`statiUtente.${utente.stato}`, { defaultValue: utente.stato })}</dd>
        {automatici.length > 0 && (
          <>
            <dt>{t("utenti.ruoliAutomatici")}</dt>
            <dd>{automatici.map((r) => t(`ruoli.${r}`, { defaultValue: r })).join(", ")}</dd>
          </>
        )}
        <dt>{t("utenti.duePassaggi")}</dt>
        <dd>{t(utente.duePassaggiAttiva ? "utenti.attiva" : "utenti.nonAttiva")}</dd>
        {(utente.telegramCollegato || utente.ruoli.includes("volontario")) && (
          <>
            <dt>{t("utenti.telegram")}</dt>
            <dd>{t(utente.telegramCollegato ? "utenti.collegato" : "utenti.nonCollegato")}</dd>
          </>
        )}
        <dt>{t("utenti.ultimoAccesso")}</dt>
        <dd>{utente.ultimoAccessoIl ? quando(utente.ultimoAccessoIl) : t("utenti.maiEntrato")}</dd>
        <dt>{t("utenti.iscrittoIl")}</dt>
        <dd>{quando(utente.creatoIl)}</dd>
      </dl>

      {modifica.errore && <Avviso tipo="errore">{modifica.errore}</Avviso>}
      {fatto && <Avviso tipo="successo">{fatto}</Avviso>}

      <fieldset className="gruppo">
        <legend>{t("utenti.ruoli")}</legend>
        {RUOLI_ASSEGNABILI.map((r) => (
          <IonCheckbox
            key={r}
            className="casella-modulo"
            labelPlacement="end"
            justify="start"
            checked={scelte.ruoli.includes(r)}
            disabled={modifica.inCorso}
            onIonChange={(e) => cambia({ ruoli: alterna(scelte.ruoli, r, e.detail.checked) })}
          >
            {t(`utenti.assegna.${r}`)}
          </IonCheckbox>
        ))}
        <p className="nota">{t("utenti.notaRuoli")}</p>
      </fieldset>

      {scelte.ruoli.includes("volontario") && (
        <fieldset className="gruppo">
          <legend>{t("utenti.azioni")}</legend>
          {AZIONI.map((a) => (
            <IonCheckbox
              key={a}
              className="casella-modulo"
              labelPlacement="end"
              justify="start"
              checked={scelte.permessi.includes(a)}
              disabled={modifica.inCorso}
              onIonChange={(e) => cambia({ permessi: alterna(scelte.permessi, a, e.detail.checked) })}
            >
              {t(`azioni.${a}`)}
            </IonCheckbox>
          ))}
          <p className="nota">{t("utenti.notaAzioni")}</p>
        </fieldset>
      )}

      <IonButton disabled={!cambiato || modifica.inCorso} onClick={chiediESalva}>
        {t("utenti.salva")}
      </IonButton>
      {utente.telegramCollegato && (
        <IonButton color="danger" fill="outline" disabled={modifica.inCorso} onClick={() => setDomanda("scollegaTelegram")}>
          {t("utenti.scollegaTelegram")}
        </IonButton>
      )}
      {utente.stato === "attivo" && (
        <IonButton color="danger" fill="outline" disabled={modifica.inCorso} onClick={() => setDomanda(seStesso ? "disattivaSe" : "disattiva")}>
          {t("utenti.disattiva")}
        </IonButton>
      )}
      {utente.stato === "disattivato" && (
        <IonButton color="secondary" fill="outline" disabled={modifica.inCorso} onClick={() => void riattiva()}>
          {t("utenti.riattiva")}
        </IonButton>
      )}

      <IonAlert
        isOpen={domanda !== null}
        header={t("utenti.confermi")}
        message={domanda ? t(`utenti.domande.${domanda}`, { nome }) : undefined}
        buttons={[
          { text: t("comune.annulla"), role: "cancel" },
          {
            text: t("comune.conferma"),
            handler: () => void (domanda === "scollegaTelegram" ? scollegaTelegram() : domanda === "disattiva" || domanda === "disattivaSe" ? disattiva() : salva()),
          },
        ]}
        onDidDismiss={() => setDomanda(null)}
      />
    </PaginaGestione>
  );
}
