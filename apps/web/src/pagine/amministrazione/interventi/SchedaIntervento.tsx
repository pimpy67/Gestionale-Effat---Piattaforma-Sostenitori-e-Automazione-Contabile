import { IonButton } from "@ionic/react";
import { useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate, useParams } from "react-router-dom";
import { Avviso } from "../../../componenti/Avviso";
import { Caricamento } from "../../../componenti/Caricamento";
import { PaginaGestione } from "../../../componenti/PaginaGestione";
import { api, type Schemi } from "../../../servizi/api";
import { dataLeggibile } from "../../../servizi/date";
import { useInvio } from "../../../servizi/useInvio";
import { useLettura } from "../../../servizi/useLettura";
import { useLinkFoto } from "../../../servizi/useLinkFoto";
import { useSessione } from "../../../sessione/ContestoSessione";
import { CaricaProve } from "./CaricaProve";

type Intervento = Schemi["InterventoRisposta"];
type Prova = Schemi["ProvaRisposta"];
const STATI = ["pagato", "in_corso", "realizzato"] as const;

// Un aiuto con la sua checklist: ogni voce si completa con una o più foto o PDF (VOL-01, FR-INT-03).
export default function SchedaIntervento() {
  const { t } = useTranslation();
  const { id = "" } = useParams();
  const { stato } = useSessione();
  const { dati, setDati, errore } = useLettura(() => api.GET("/api/v1/interventi/{id}", { params: { path: { id } } }), id);
  // Il volontario riapre solo le foto che ha caricato lui, e non può nasconderle o eliminarle (FR-FOTO-01).
  const amministratore = stato.fase === "autenticato" && stato.profilo.ruoli.includes("amministratore");

  return (
    <PaginaGestione titolo={t("interventi.scheda")} indietro="/amministrazione/interventi">
      {errore && <Avviso tipo="errore">{errore}</Avviso>}
      {!dati && !errore && <Caricamento testo={t("comune.caricamento")} />}
      {dati && (
        <>
          <h1>{dati.titolo ?? dati.categoria}</h1>
          <p>{[dati.beneficiario, dati.villaggio, dati.codiceRichiesta, t(dati.consegna ? "interventi.consegnatoIl" : "interventi.pagatoIl", { data: dataLeggibile(dati.dal) })].filter(Boolean).join(" · ")}</p>
          <Avanzamento intervento={dati} aggiorna={setDati} />
          {!dati.consensoFoto && <Avviso tipo="attenzione">{t("interventi.senzaConsenso")}</Avviso>}
          {dati.consegna && dati.prove.every((p) => p.file.length === 0) && <AnnullaConsegna id={dati.id} />}
          <h2>{t("interventi.prove")}</h2>
          <p className="nota">{t("interventi.proveNota")}</p>
          {dati.prove.map((p) => (
            <VoceProva key={p.id} intervento={dati} prova={p} amministratore={amministratore} aggiorna={setDati} />
          ))}
        </>
      )}
    </PaginaGestione>
  );
}

// "Rendicontato" arriva da solo con l'ultima prova: gli altri stati si segnano a mano.
function Avanzamento({ intervento, aggiorna }: { intervento: Intervento; aggiorna: (i: Intervento) => void }) {
  const { t } = useTranslation();
  const idStato = useId();
  const { invia, inCorso, errore } = useInvio();
  if (intervento.stato === "rendicontato") return <Avviso tipo="successo">{t("interventi.completo", { data: dataLeggibile(intervento.rendicontatoIl!) })}</Avviso>;

  async function cambia(stato: (typeof STATI)[number]) {
    const esito = await invia(() => api.PATCH("/api/v1/interventi/{id}", { params: { path: { id: intervento.id } }, body: { stato } }));
    if (esito.ok && esito.data) aggiorna(esito.data);
  }
  return (
    <div className="campo-file">
      <label htmlFor={idStato}>{t("interventi.stato")}</label>
      <select id={idStato} value={intervento.stato} disabled={inCorso} onChange={(e) => void cambia(e.target.value as (typeof STATI)[number])}>
        {STATI.map((s) => (
          <option key={s} value={s}>
            {t(`sostegni.stati.${s}`)}
          </option>
        ))}
      </select>
      {errore && <Avviso tipo="errore">{errore}</Avviso>}
    </div>
  );
}

// Una consegna registrata per errore si annulla finché non ha prove: le donazioni tornano in attesa.
function AnnullaConsegna({ id }: { id: string }) {
  const { t } = useTranslation();
  const naviga = useNavigate();
  const [chiedi, setChiedi] = useState(false);
  const { invia, inCorso, errore } = useInvio();

  async function annulla() {
    if ((await invia(() => api.DELETE("/api/v1/consegne/{id}", { params: { path: { id } } }))).ok) naviga("/amministrazione/interventi", { replace: true });
  }
  return (
    <div>
      {errore && <Avviso tipo="errore">{errore}</Avviso>}
      {chiedi ? (
        <>
          <p>{t("consegne.annullaSpiega")}</p>
          <IonButton size="small" color="danger" disabled={inCorso} onClick={() => void annulla()}>
            {t("consegne.annullaDavvero")}
          </IonButton>
          <IonButton size="small" fill="clear" onClick={() => setChiedi(false)}>
            {t("consegne.tieni")}
          </IonButton>
        </>
      ) : (
        <IonButton size="small" fill="clear" color="danger" onClick={() => setChiedi(true)}>
          {t("consegne.annulla")}
        </IonButton>
      )}
    </div>
  );
}

function VoceProva({ intervento, prova, amministratore, aggiorna }: { intervento: Intervento; prova: Prova; amministratore: boolean; aggiorna: (i: Intervento) => void }) {
  const { t } = useTranslation();
  const { invia, inCorso, errore } = useInvio();
  const [daEliminare, setDaEliminare] = useState<string | null>(null);
  const link = useLinkFoto(prova.file.filter((f) => amministratore || f.tipo === "foto").map((f) => f.id));
  const file = amministratore ? prova.file : prova.file.filter((f) => link[f.id]);

  async function togli(fileId: string, azione: "nascondi" | "mostra" | "elimina") {
    const path = { id: intervento.id, fileId };
    const esito = await invia(() =>
      azione === "elimina" ? api.DELETE("/api/v1/interventi/{id}/file/{fileId}", { params: { path } }) : api.PATCH("/api/v1/interventi/{id}/file/{fileId}", { params: { path }, body: { nascosto: azione === "nascondi" } }),
    );
    setDaEliminare(null);
    if (esito.ok && esito.data) aggiorna(esito.data);
  }

  return (
    <section aria-label={prova.nome}>
      <h3>
        {prova.completataIl ? "✓ " : ""}
        {prova.nome}
      </h3>
      <p>{prova.completataIl ? t("interventi.arrivata", { count: prova.file.length, data: dataLeggibile(prova.completataIl) }) : t("interventi.manca")}</p>
      {errore && <Avviso tipo="errore">{errore}</Avviso>}
      {file.length > 0 && (
        <ul className="righe-carrello" aria-label={t("interventi.fileDi", { nome: prova.nome })}>
          {file.map((f) => (
            <li key={f.id}>
              <div>
                {f.tipo === "foto" && link[f.id] && <img src={link[f.id]} alt={t("sostegni.contenuti.altFoto", { data: dataLeggibile(f.creatoIl) })} width={160} />}
                {link[f.id] && (
                  <a href={link[f.id]} target="_blank" rel="noopener noreferrer">
                    {t(f.tipo === "foto" ? "interventi.apriFoto" : "interventi.apriDocumento")}
                  </a>
                )}{" "}
                <span className="nota">{[dataLeggibile(f.creatoIl), f.nascosto && t("interventi.nascosta")].filter(Boolean).join(" · ")}</span>
              </div>
              {amministratore && (
                <div>
                  <IonButton size="small" fill="outline" disabled={inCorso} onClick={() => void togli(f.id, f.nascosto ? "mostra" : "nascondi")}>
                    {t(f.nascosto ? "interventi.mostra" : "interventi.nascondi")}
                  </IonButton>
                  {daEliminare === f.id ? (
                    <>
                      <IonButton size="small" color="danger" disabled={inCorso} onClick={() => void togli(f.id, "elimina")}>
                        {t("interventi.eliminaDavvero")}
                      </IonButton>
                      <IonButton size="small" fill="clear" onClick={() => setDaEliminare(null)}>
                        {t("comune.annulla")}
                      </IonButton>
                    </>
                  ) : (
                    <IonButton size="small" fill="clear" color="danger" disabled={inCorso} onClick={() => setDaEliminare(f.id)}>
                      {t("interventi.elimina")}
                    </IonButton>
                  )}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      <CaricaProve interventoId={intervento.id} prova={prova} aggiorna={aggiorna} />
    </section>
  );
}
