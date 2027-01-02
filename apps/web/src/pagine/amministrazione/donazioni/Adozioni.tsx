import { IonButton } from "@ionic/react";
import { useId, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { useSearchParams } from "react-router-dom";
import { Avviso } from "../../../componenti/Avviso";
import { CampoTesto } from "../../../componenti/CampoTesto";
import { Caricamento } from "../../../componenti/Caricamento";
import { FiltroPeriodo, type Periodo } from "../../../componenti/FiltroPeriodo";
import { PaginaGestione } from "../../../componenti/PaginaGestione";
import { Paginazione } from "../../../componenti/Paginazione";
import { api, type Schemi } from "../../../servizi/api";
import { dataLeggibile, oggi } from "../../../servizi/date";
import { useScarica } from "../../../servizi/scarica";
import { useInvio } from "../../../servizi/useInvio";
import { useLettura } from "../../../servizi/useLettura";
import { AREA_GESTIONE } from "../../../sessione/PaginaAmministratore";

type Vista = "attiva" | "nonRinnovate" | "chiusa";
const VISTE: readonly Vista[] = ["attiva", "nonRinnovate", "chiusa"];

// Adozioni con gli anni pagati; si chiudono con data e motivo e il bambino torna disponibile (AMM-03).
export default function Adozioni() {
  const { t } = useTranslation();
  const idVista = useId();
  const [parametri] = useSearchParams(); // dalle Scadenze si arriva già su quelle non rinnovate
  const [vista, setVista] = useState<Vista>(VISTE.find((v) => v === parametri.get("vista")) ?? "attiva");
  const [pagina, setPagina] = useState(1);
  const [daChiudere, setDaChiudere] = useState<string | null>(null);
  const [chiusa, setChiusa] = useState<string | null>(null);
  const [periodo, setPeriodo] = useState<Periodo>({});
  const file = useScarica();
  const filtri = { ...periodo, ...(vista === "nonRinnovate" ? { nonRinnovate: true } : { stato: vista }) };
  const { dati, errore, ricarica } = useLettura(() => api.GET("/api/v1/adozioni", { params: { query: { ...filtri, page: pagina } } }), JSON.stringify([pagina, filtri]));

  return (
    <PaginaGestione titolo={t("adozioni.titolo")} indietro={AREA_GESTIONE}>
      <h1>{t("adozioni.titolo")}</h1>
      <div className="campo-file">
        <label htmlFor={idVista}>{t("adozioni.mostra")}</label>
        <select
          id={idVista}
          value={vista}
          onChange={(e) => {
            setVista(e.target.value as Vista);
            setPagina(1);
          }}
        >
          {VISTE.map((v) => (
            <option key={v} value={v}>
              {t(`adozioni.viste.${v}`)}
            </option>
          ))}
        </select>
      </div>
      <FiltroPeriodo etichetta={t("filtro.adozioni")} scegli={(p) => { setPeriodo(p); setPagina(1); }} file={file} scarica={() => void file.scarica("adozioni.csv", () => api.GET("/api/v1/adozioni/csv", { params: { query: filtri }, parseAs: "blob" }))} />
      {errore && <Avviso tipo="errore">{errore}</Avviso>}
      {chiusa && <Avviso tipo="successo">{t("adozioni.fatto", { nome: chiusa })}</Avviso>}
      {!dati && !errore && <Caricamento testo={t("comune.caricamento")} />}
      {dati && (
        <>
          <p role="status">{t("adozioni.trovate", { count: dati.totalItems })}</p>
          <ul className="righe-carrello" aria-label={t("adozioni.titolo")}>
            {dati.items.map((a) => (
              <li key={a.id}>
                <div>
                  <strong>{a.nomeBambino}</strong> <span className="nota">{a.codiceBambino}</span> · {a.sostenitore} <span className="nota">{a.email}</span>
                  <br />
                  <span className="nota">
                    {t("adozioni.dal", { data: dataLeggibile(a.inizio) })} · {a.annualita.map((x) => `${x.anno}: ${t(`sostegni.annualita.${x.stato}`)}`).join(" · ")}
                    {a.fine && ` · ${t("sostegni.chiusa", { data: dataLeggibile(a.fine) })}: ${a.motivoChiusura}`}
                  </span>
                </div>
                {a.stato === "attiva" && daChiudere !== a.id && (
                  <IonButton size="small" fill="outline" aria-label={t("adozioni.chiudiDi", { nome: a.nomeBambino })} onClick={() => setDaChiudere(a.id)}>
                    {t("adozioni.chiudi")}
                  </IonButton>
                )}
                {daChiudere === a.id && (
                  <FormChiusura
                    adozione={a}
                    annulla={() => setDaChiudere(null)}
                    fatto={() => {
                      setDaChiudere(null);
                      setChiusa(a.nomeBambino);
                      void ricarica();
                    }}
                  />
                )}
              </li>
            ))}
          </ul>
          {dati.totalItems > dati.pageSize && <Paginazione pagina={dati.page} dimensione={dati.pageSize} totale={dati.totalItems} vai={setPagina} />}
        </>
      )}
    </PaginaGestione>
  );
}

function FormChiusura({ adozione, annulla, fatto }: { adozione: Schemi["AdozioneAmministratoreRisposta"]; annulla: () => void; fatto: () => void }) {
  const { t } = useTranslation();
  const invio = useInvio();
  const [data, setData] = useState(oggi());
  const nonRinnovata = adozione.annualita.some((x) => x.stato === "non_rinnovata");
  const [motivo, setMotivo] = useState(nonRinnovata ? t("adozioni.mancatoRinnovo") : "");

  async function invia(evento: FormEvent) {
    evento.preventDefault();
    const esito = await invio.invia(() => api.POST("/api/v1/adozioni/{id}/chiusura", { params: { path: { id: adozione.id } }, body: { data, motivo } }));
    if (esito.ok) fatto();
  }

  return (
    <form className="pagina-modulo" onSubmit={(e) => void invia(e)} noValidate aria-label={t("adozioni.chiudiDi", { nome: adozione.nomeBambino })}>
      <p>{t("adozioni.spiega")}</p>
      <CampoTesto etichetta={t("adozioni.data")} valore={data} cambia={setData} name="data" type="date" errore={invio.campi.data} />
      <CampoTesto etichetta={t("adozioni.motivo")} valore={motivo} cambia={setMotivo} name="motivo" maxlength={500} errore={invio.campi.motivo} />
      {invio.errore && <Avviso tipo="errore">{invio.errore}</Avviso>}
      <IonButton type="submit" size="small" disabled={invio.inCorso || !motivo.trim()}>
        {t("adozioni.conferma")}
      </IonButton>
      <IonButton size="small" fill="clear" onClick={annulla}>
        {t("comune.annulla")}
      </IonButton>
    </form>
  );
}
