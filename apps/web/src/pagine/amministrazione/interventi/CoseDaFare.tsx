import { IonButton } from "@ionic/react";
import { useId, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { Avviso } from "../../../componenti/Avviso";
import { CampoTesto } from "../../../componenti/CampoTesto";
import { Caricamento } from "../../../componenti/Caricamento";
import { PaginaGestione } from "../../../componenti/PaginaGestione";
import { Paginazione } from "../../../componenti/Paginazione";
import { api, type Schemi } from "../../../servizi/api";
import { dataLeggibile } from "../../../servizi/date";
import { useInvio } from "../../../servizi/useInvio";
import { useLettura } from "../../../servizi/useLettura";
import { useSessione } from "../../../sessione/ContestoSessione";
import { AREA_GESTIONE, puoGestire } from "../../../sessione/PaginaAmministratore";

type Cosa = Schemi["CosaDaFareRisposta"];
const PERMESSO = { prove: "carica_prove", scheda: "aggiorna_schede", bozza: "prepara_richieste" } as const;
const TIPI = Object.keys(PERMESSO) as Cosa["tipo"][];
const PAGINA = { prove: "interventi", scheda: "bambini", bozza: "richieste" } as const;

// Che cosa posso fare adesso, dalla voce più vecchia (VOL-03). Il controllo dei permessi lo fa l'API.
export default function CoseDaFare() {
  const { t } = useTranslation();
  const idTipo = useId();
  const { stato } = useSessione();
  const [villaggio, setVillaggio] = useState("");
  const [query, setQuery] = useState<{ page: number; tipo?: Cosa["tipo"]; villaggio?: string }>({ page: 1 });
  const { dati, errore, ricarica } = useLettura(() => api.GET("/api/v1/cose-da-fare", { params: { query } }), JSON.stringify(query));
  if (stato.fase !== "autenticato") return null;
  const { profilo } = stato;
  const amministratore = profilo.ruoli.includes("amministratore");
  const tipi = TIPI.filter((tipo) => puoGestire(profilo, PERMESSO[tipo]));

  function cerca(evento: FormEvent) {
    evento.preventDefault();
    setQuery({ ...query, page: 1, villaggio: villaggio.trim() || undefined });
  }

  return (
    <PaginaGestione titolo={t("cose.titolo")} indietro={AREA_GESTIONE}>
      <h1>{t("cose.titolo")}</h1>
      {tipi.length === 0 ? (
        <p>{t("cose.senzaPermessi")}</p>
      ) : (
        <>
          <p>{t("cose.spiega")}</p>
          <div className="campo-file">
            <label htmlFor={idTipo}>{t("adozioni.mostra")}</label>
            <select id={idTipo} value={query.tipo ?? ""} onChange={(e) => setQuery({ ...query, page: 1, tipo: (e.target.value || undefined) as Cosa["tipo"] | undefined })}>
              <option value="">{t("cose.tutte")}</option>
              {tipi.map((tipo) => (
                <option key={tipo} value={tipo}>
                  {t(`cose.tipi.${tipo}`)}
                </option>
              ))}
            </select>
          </div>
          <form onSubmit={cerca} noValidate role="search">
            <CampoTesto etichetta={t("cose.villaggio")} valore={villaggio} cambia={setVillaggio} name="villaggio" maxlength={100} />
            <IonButton type="submit" fill="outline">
              {t("richieste.cerca")}
            </IonButton>
          </form>
          {errore && <Avviso tipo="errore">{errore}</Avviso>}
          {!dati && !errore && <Caricamento testo={t("comune.caricamento")} />}
          {dati && (
            <>
              <p role="status">{t("cose.trovate", { count: dati.totalItems })}</p>
              <ul className="righe-carrello" aria-label={t("cose.titolo")}>
                {dati.items.map((c) => (
                  <li key={`${c.tipo}-${c.id}`}>
                    <div>
                      <Link to={`/amministrazione/${PAGINA[c.tipo]}/${c.id}`}>{c.titolo}</Link>
                      <br />
                      <span className="nota">{[t(`cose.tipi.${c.tipo}`), c.beneficiario, c.villaggio, t(`cose.dal.${c.tipo}`, { data: dataLeggibile(c.dal) })].filter(Boolean).join(" · ")}</span>
                      {c.dettaglio && (
                        <>
                          <br />
                          {t(c.tipo === "prove" ? "interventi.mancano" : "cose.nota", { prove: c.dettaglio, nota: c.dettaglio })}
                        </>
                      )}
                    </div>
                    {c.tipo === "prove" && <PresaInCarico cosa={c} amministratore={amministratore} ricarica={ricarica} />}
                  </li>
                ))}
              </ul>
              {dati.totalItems > dati.pageSize && <Paginazione pagina={dati.page} dimensione={dati.pageSize} totale={dati.totalItems} vai={(page) => setQuery({ ...query, page })} />}
            </>
          )}
        </>
      )}
    </PaginaGestione>
  );
}

// Una voce già presa non si può prendere; l'amministratore la può assegnare a un'altra persona (VOL-03 AC-03).
function PresaInCarico({ cosa, amministratore, ricarica }: { cosa: Cosa; amministratore: boolean; ricarica: () => Promise<void> }) {
  const { t } = useTranslation();
  const [assegna, setAssegna] = useState(false);
  const { invia, inCorso, errore } = useInvio();
  const params = { path: { id: cosa.id } };

  async function prendi(utenteId?: string) {
    const esito = await invia(() => api.POST("/api/v1/interventi/{id}/presa-in-carico", { params, body: { utenteId } }));
    setAssegna(false);
    if (esito.ok) await ricarica();
  }
  async function lascia() {
    if ((await invia(() => api.DELETE("/api/v1/interventi/{id}/presa-in-carico", { params }))).ok) await ricarica();
  }

  return (
    <div>
      {cosa.incaricato && <p>{cosa.mia ? t("cose.mia") : t("cose.presaDa", { nome: cosa.incaricato })}</p>}
      {errore && <Avviso tipo="errore">{errore}</Avviso>}
      {!cosa.incaricato && (
        <IonButton size="small" disabled={inCorso} onClick={() => void prendi()}>
          {t("cose.prendo")}
        </IonButton>
      )}
      {cosa.incaricato && (cosa.mia || amministratore) && (
        <IonButton size="small" fill="outline" disabled={inCorso} onClick={() => void lascia()}>
          {t("cose.lascio")}
        </IonButton>
      )}
      {amministratore && !assegna && (
        <IonButton size="small" fill="clear" disabled={inCorso} onClick={() => setAssegna(true)}>
          {t("cose.assegna")}
        </IonButton>
      )}
      {assegna && <SceltaVolontario inCorso={inCorso} scegli={(id) => void prendi(id)} annulla={() => setAssegna(false)} />}
    </div>
  );
}

function SceltaVolontario({ inCorso, scegli, annulla }: { inCorso: boolean; scegli: (id: string) => void; annulla: () => void }) {
  const { t } = useTranslation();
  const id = useId();
  const { dati, errore } = useLettura(() => api.GET("/api/v1/cose-da-fare/volontari"), "volontari");
  if (errore) return <Avviso tipo="errore">{errore}</Avviso>;
  return (
    <div className="campo-file">
      <label htmlFor={id}>{t("cose.aChi")}</label>
      <select id={id} value="" disabled={inCorso || !dati} onChange={(e) => scegli(e.target.value)}>
        <option value="">{t(dati?.length === 0 ? "cose.nessunVolontario" : "cose.scegli")}</option>
        {dati?.map((v) => (
          <option key={v.id} value={v.id}>
            {v.nome}
          </option>
        ))}
      </select>
      <IonButton size="small" fill="clear" onClick={annulla}>
        {t("comune.annulla")}
      </IonButton>
    </div>
  );
}
