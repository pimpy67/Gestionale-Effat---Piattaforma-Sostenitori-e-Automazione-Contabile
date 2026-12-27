import { IonButton } from "@ionic/react";
import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { Avviso } from "../../../componenti/Avviso";
import { CampoTesto } from "../../../componenti/CampoTesto";
import { Caricamento } from "../../../componenti/Caricamento";
import { PaginaGestione } from "../../../componenti/PaginaGestione";
import { api, type Schemi } from "../../../servizi/api";
import { dataLeggibile } from "../../../servizi/date";
import { useInvio } from "../../../servizi/useInvio";
import { useLettura } from "../../../servizi/useLettura";

type Voce = Schemi["VoceInAttesaRisposta"];
type Famiglia = Schemi["FamigliaConsegnaRisposta"];

// Registra la consegna di una voce fissa: che cosa, a quale famiglia, poi le foto (VOL-01 AC-04, FR-INT-08).
export default function Consegna() {
  const { t } = useTranslation();
  const naviga = useNavigate();
  const { dati, errore, ricarica } = useLettura(() => api.GET("/api/v1/consegne/in-attesa"), "in-attesa");
  const [voce, setVoce] = useState<Voce | null>(null);
  const [famiglia, setFamiglia] = useState<Famiglia | null>(null);
  const { invia, inCorso, errore: errorePost } = useInvio();

  async function conferma() {
    const esito = await invia(() => api.POST("/api/v1/consegne", { body: { categoriaId: voce!.categoriaId, codiceFamiglia: famiglia!.codice } }));
    if (esito.ok && esito.data) naviga(`/amministrazione/interventi/${esito.data.id}`, { replace: true });
    else await ricarica();
  }

  return (
    <PaginaGestione titolo={t("consegne.titolo")} indietro="/amministrazione/interventi">
      <h1>{t("consegne.titolo")}</h1>
      <p>{t("consegne.spiega")}</p>
      {errore && <Avviso tipo="errore">{errore}</Avviso>}
      {!dati && !errore && <Caricamento testo={t("comune.caricamento")} />}
      {dati?.length === 0 && !voce && <p>{t("consegne.nessuna")}</p>}
      {dati && dati.length > 0 && !voce && (
        <>
          <h2>{t("consegne.cosa")}</h2>
          <ul className="righe-carrello" aria-label={t("consegne.cosa")}>
            {dati.map((v) => (
              <li key={v.categoriaId}>
                <div>
                  <strong>{v.nome}</strong>
                  <br />
                  <span className="nota">{t("consegne.donazioni", { count: v.donazioni, data: dataLeggibile(v.dal) })}</span>
                </div>
                <IonButton size="small" fill="outline" aria-label={t("consegne.scegliVoce", { nome: v.nome })} onClick={() => setVoce(v)}>
                  {t("consegne.scegli")}
                </IonButton>
              </li>
            ))}
          </ul>
        </>
      )}
      {voce && !famiglia && (
        <>
          <Scelta testo={t("consegne.voceScelta", { nome: voce.nome })} cambia={() => setVoce(null)} />
          <CercaFamiglia scegli={setFamiglia} />
        </>
      )}
      {voce && famiglia && (
        <>
          <Scelta testo={t("consegne.voceScelta", { nome: voce.nome })} cambia={() => setVoce(null)} />
          <Scelta testo={t("consegne.famigliaScelta", { famiglia: descrivi(famiglia) })} cambia={() => setFamiglia(null)} />
          {!famiglia.consensoFoto && <Avviso tipo="attenzione">{t("interventi.senzaConsenso")}</Avviso>}
          <p>{t("consegne.effetto", { count: voce.donazioni })}</p>
          {errorePost && <Avviso tipo="errore">{errorePost}</Avviso>}
          <IonButton disabled={inCorso} onClick={() => void conferma()}>
            {t("consegne.conferma")}
          </IonButton>
        </>
      )}
    </PaginaGestione>
  );
}

const descrivi = (f: Famiglia) => [f.codice, f.villaggio, f.bambini.join(", ")].filter(Boolean).join(" · ");

function Scelta({ testo, cambia }: { testo: string; cambia: () => void }) {
  const { t } = useTranslation();
  return (
    <p>
      {testo}{" "}
      <IonButton size="small" fill="clear" aria-label={`${t("consegne.cambia")}: ${testo}`} onClick={cambia}>
        {t("consegne.cambia")}
      </IonButton>
    </p>
  );
}

function CercaFamiglia({ scegli }: { scegli: (f: Famiglia) => void }) {
  const { t } = useTranslation();
  const [testo, setTesto] = useState("");
  const [trovate, setTrovate] = useState<Famiglia[] | null>(null);
  const { invia, inCorso, errore } = useInvio();

  async function cerca(evento: FormEvent) {
    evento.preventDefault();
    if (!testo.trim()) return;
    const esito = await invia(() => api.GET("/api/v1/consegne/famiglie", { params: { query: { testo: testo.trim() } } }));
    if (esito.ok && esito.data) setTrovate(esito.data);
  }

  return (
    <>
      <h2>{t("consegne.aChi")}</h2>
      <form onSubmit={(e) => void cerca(e)} noValidate role="search">
        <CampoTesto etichetta={t("consegne.cercaFamiglia")} valore={testo} cambia={setTesto} name="famiglia" maxlength={100} />
        <IonButton type="submit" fill="outline" disabled={inCorso}>
          {t("richieste.cerca")}
        </IonButton>
      </form>
      {errore && <Avviso tipo="errore">{errore}</Avviso>}
      {trovate?.length === 0 && <p role="status">{t("consegne.nessunaFamiglia")}</p>}
      {trovate && trovate.length > 0 && (
        <ul className="righe-carrello" aria-label={t("consegne.aChi")}>
          {trovate.map((f) => (
            <li key={f.codice}>
              <span>{descrivi(f)}</span>
              <IonButton size="small" fill="outline" aria-label={t("consegne.scegliVoce", { nome: f.codice })} onClick={() => scegli(f)}>
                {t("consegne.scegli")}
              </IonButton>
            </li>
          ))}
        </ul>
      )}
      {trovate?.length === 20 && <p className="nota">{t("consegne.troppe")}</p>}
    </>
  );
}
