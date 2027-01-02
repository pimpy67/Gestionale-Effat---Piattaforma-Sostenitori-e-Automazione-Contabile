import { IonButton, IonSelect, IonSelectOption, useIonViewWillEnter } from "@ionic/react";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Link, useSearchParams } from "react-router-dom";
import { Avviso } from "../../../componenti/Avviso";
import { Distintivo } from "../../../componenti/Distintivo";
import { CampoTesto } from "../../../componenti/CampoTesto";
import { Caricamento } from "../../../componenti/Caricamento";
import { PaginaGestione } from "../../../componenti/PaginaGestione";
import { Paginazione } from "../../../componenti/Paginazione";
import { api, type Schemi } from "../../../servizi/api";
import { useInvio } from "../../../servizi/useInvio";
import { AREA_GESTIONE } from "../../../sessione/PaginaAmministratore";

const RUOLI = ["simpatizzante", "sostenitore", "volontario", "amministratore", "socio"] as const;
const STATI = ["attivo", "disattivato", "archiviato"] as const;
const TUTTI = "tutti";

const scelta = <T extends string>(valore: string | null, ammessi: readonly T[]) => ammessi.find((v) => v === valore);

// Elenco degli utenti (AMM-08): solo per l'amministratore. I filtri stanno nell'indirizzo,
// così tornando dalla scheda di una persona si ritrova la stessa ricerca.
export default function Utenti() {
  const { t } = useTranslation();
  const [parametri, setParametri] = useSearchParams();
  const ruolo = scelta(parametri.get("ruolo"), RUOLI);
  const stato = scelta(parametri.get("stato"), STATI);
  const cerca = parametri.get("cerca") ?? "";
  const pagina = Math.max(1, Math.trunc(Number(parametri.get("pagina"))) || 1);

  const [testo, setTesto] = useState(cerca);
  const [elenco, setElenco] = useState<Schemi["PaginaUtentiRisposta"] | null>(null);
  const { inCorso, errore, invia } = useInvio();
  const ultima = useRef(0);

  const carica = useCallback(async () => {
    const numero = ++ultima.current;
    const esito = await invia(() =>
      api.GET("/api/v1/utenti", {
        params: { query: { page: pagina, sort: "cognome", ruolo, stato, cerca: cerca || undefined } },
      }),
    );
    // Se nel frattempo è partita un'altra ricerca, questa risposta è vecchia.
    if (numero === ultima.current) setElenco(esito.ok && esito.data ? esito.data : null);
  }, [invia, pagina, ruolo, stato, cerca]);

  useEffect(() => void carica(), [carica]);

  // Ionic tiene viva la pagina: tornando dalla scheda di una persona l'elenco va riletto.
  const giaVista = useRef(false);
  useIonViewWillEnter(() => {
    if (giaVista.current) void carica();
    giaVista.current = true;
  }, [carica]);

  function filtra(nuovi: Record<string, string>) {
    const prossimi = new URLSearchParams(parametri);
    if (!("pagina" in nuovi)) prossimi.delete("pagina"); // un filtro nuovo riparte dalla prima pagina
    for (const [nome, valore] of Object.entries(nuovi)) {
      if (valore && valore !== TUTTI) prossimi.set(nome, valore);
      else prossimi.delete(nome);
    }
    setParametri(prossimi, { replace: true });
  }

  function avviaRicerca(evento: FormEvent) {
    evento.preventDefault();
    filtra({ cerca: testo.trim() });
  }

  return (
    <PaginaGestione titolo={t("utenti.titolo")} indietro={AREA_GESTIONE}>
      <h1>{t("utenti.titolo")}</h1>
      <form className="filtri" onSubmit={avviaRicerca} role="search">
        <CampoTesto etichetta={t("utenti.cerca")} valore={testo} cambia={setTesto} name="cerca" maxlength={100} />
        <IonSelect
          label={t("utenti.ruolo")}
          labelPlacement="stacked"
          fill="outline"
          interface="popover"
          value={ruolo ?? TUTTI}
          onIonChange={(e) => filtra({ ruolo: String(e.detail.value) })}
        >
          <IonSelectOption value={TUTTI}>{t("utenti.tutti")}</IonSelectOption>
          {RUOLI.map((r) => (
            <IonSelectOption key={r} value={r}>
              {t(`ruoli.${r}`)}
            </IonSelectOption>
          ))}
        </IonSelect>
        <IonSelect
          label={t("utenti.stato")}
          labelPlacement="stacked"
          fill="outline"
          interface="popover"
          value={stato ?? TUTTI}
          onIonChange={(e) => filtra({ stato: String(e.detail.value) })}
        >
          <IonSelectOption value={TUTTI}>{t("utenti.tutti")}</IonSelectOption>
          {STATI.map((s) => (
            <IonSelectOption key={s} value={s}>
              {t(`statiUtente.${s}`)}
            </IonSelectOption>
          ))}
        </IonSelect>
        <IonButton type="submit">{t("utenti.avviaRicerca")}</IonButton>
      </form>

      {errore && <Avviso tipo="errore">{errore}</Avviso>}
      {inCorso && !elenco && <Caricamento testo={t("comune.caricamento")} />}
      {elenco && (
        <>
          <p role="status">{t("utenti.trovati", { count: elenco.totalItems })}</p>
          {elenco.items.length > 0 && (
            <table className="tabella">
              <thead>
                <tr>
                  <th scope="col">{t("utenti.persona")}</th>
                  <th scope="col">{t("campi.email")}</th>
                  <th scope="col">{t("utenti.ruoli")}</th>
                  <th scope="col">{t("utenti.stato")}</th>
                </tr>
              </thead>
              <tbody>
                {elenco.items.map((u) => (
                  <tr key={u.id}>
                    <td>
                      <Link to={`/amministrazione/utenti/${u.id}`}>
                        {u.cognome} {u.nome}
                      </Link>
                    </td>
                    <td className="email">{u.email}</td>
                    <td>{u.ruoli.map((r) => t(`ruoli.${r}`, { defaultValue: r })).join(", ")}</td>
                    <td>
                      <Distintivo stato={u.stato}>{t(`statiUtente.${u.stato}`, { defaultValue: u.stato })}</Distintivo>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <Paginazione
            pagina={elenco.page}
            dimensione={elenco.pageSize}
            totale={elenco.totalItems}
            vai={(p) => filtra({ pagina: String(p) })}
          />
        </>
      )}
    </PaginaGestione>
  );
}
