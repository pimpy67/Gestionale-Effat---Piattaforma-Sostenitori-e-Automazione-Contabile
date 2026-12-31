import { IonButton } from "@ionic/react";
import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useParams } from "react-router-dom";
import { Avviso } from "../../../componenti/Avviso";
import { Caricamento } from "../../../componenti/Caricamento";
import { PaginaGestione } from "../../../componenti/PaginaGestione";
import { api, type Schemi } from "../../../servizi/api";
import { useInvio } from "../../../servizi/useInvio";
import { FormBambino } from "./FormBambino";
import { FormFamiglia, type DatiFamiglia } from "./FormFamiglia";
import { RichiesteBeneficiario } from "../richieste/RichiesteBeneficiario";
import { FotoBambino, FotoFamiglia } from "./FotoBambino";
import { NotizieBambino } from "./NotizieBambino";
import { PagelleBambino } from "./PagelleBambino";
import { FormModulo } from "./FormModulo";
import { FormUscita } from "./FormUscita";
import { SaluteBambino } from "./SaluteBambino";

type Famiglia = Schemi["FamigliaRisposta"];
type Bambino = Schemi["BambinoRisposta"];
type Scopo = keyof Famiglia["consensi"];
const SCOPI: Scopo[] = ["padrino", "pubblicazione", "compleanno", "salute"];
const ELENCO = "/amministrazione/famiglie";
// Un solo modulo dei bambini aperto alla volta, così non si scrive in quello sbagliato.
type Modulo = { tipo: "nuovo" } | { tipo: "modifica" | "uscita"; bambinoId: string };

const giorno = (data: string) => new Date(data).toLocaleDateString("it-IT", { dateStyle: "long" });

// Scheda di una famiglia (AMM-02): bambini con il codice BAM, modulo di consenso con le sue caselle.
// I dati sono solo per l'amministratore: la pagina sta dentro PaginaAmministratore.
export default function SchedaFamiglia() {
  const { id = "" } = useParams();
  const { t } = useTranslation();
  const lettura = useInvio();
  const azione = useInvio();
  const modifica = useInvio();
  const [modificaFamiglia, setModificaFamiglia] = useState(false);
  const [modulo, setModulo] = useState<Modulo | null>(null);
  const [famiglia, setFamiglia] = useState<Famiglia | null>(null);
  const [messaggio, setMessaggio] = useState<string | null>(null);
  const { invia: leggi } = lettura;

  const carica = useCallback(async () => {
    const esito = await leggi(() => api.GET("/api/v1/famiglie/{id}", { params: { path: { id } } }));
    if (esito.ok && esito.data) setFamiglia(esito.data);
  }, [id, leggi]);

  useEffect(() => {
    void carica();
  }, [carica]);

  async function salvaFamiglia(dati: DatiFamiglia) {
    setMessaggio(null);
    const esito = await modifica.invia(() => api.PATCH("/api/v1/famiglie/{id}", { params: { path: { id } }, body: dati }));
    if (!esito.ok || !esito.data) return;
    setFamiglia(esito.data);
    setModificaFamiglia(false);
    setMessaggio(t("famiglie.salvata"));
  }

  function apriModulo(nuovo: Modulo) {
    setMessaggio(null);
    setModulo(nuovo);
  }

  async function bambinoSalvato(testo: string) {
    setModulo(null);
    await carica();
    setMessaggio(testo);
  }

  async function confermaBambino(bambino: Bambino) {
    setMessaggio(null);
    const esito = await azione.invia(() =>
      api.POST("/api/v1/famiglie/bambini/{bambinoId}/conferma", { params: { path: { bambinoId: bambino.id } } }),
    );
    if (esito.ok && esito.data) {
      setMessaggio(t("famiglie.bambini.confermato", { codice: esito.data.codice ?? "—" }));
      await carica();
    }
  }

  async function revoca(scopo: Scopo) {
    setMessaggio(null);
    const esito = await azione.invia(() => api.POST("/api/v1/famiglie/{id}/revoche", { params: { path: { id } }, body: { scopo } }));
    if (esito.ok && esito.data) {
      setFamiglia(esito.data);
      setMessaggio(t("famiglie.revocato"));
    }
  }

  // La scansione si scarica con il token: l'API la restituisce come file, lo apriamo in una nuova scheda.
  async function apriScansione(moduloId: string) {
    const esito = await azione.invia(() =>
      api.GET("/api/v1/famiglie/moduli-consenso/{moduloId}/scansione", {
        params: { path: { moduloId } },
        parseAs: "blob",
      }),
    );
    if (esito.ok && esito.data instanceof Blob) {
      window.open(URL.createObjectURL(esito.data), "_blank", "noopener");
    }
  }

  function moduloSalvato(aggiornata: Famiglia) {
    setFamiglia(aggiornata);
    setMessaggio(t("famiglie.moduloSalvato"));
  }

  if (!famiglia) {
    return (
      <PaginaGestione titolo={t("famiglie.scheda")} indietro={ELENCO}>
        {lettura.errore ? <Avviso tipo="errore">{lettura.errore}</Avviso> : <Caricamento testo={t("comune.caricamento")} />}
      </PaginaGestione>
    );
  }

  const ultimo = famiglia.ultimoModulo;
  const consensiFoto = `${famiglia.consensi.padrino}-${famiglia.consensi.pubblicazione}`;
  const scelto = modulo && modulo.tipo !== "nuovo" ? famiglia.bambini?.find((b) => b.id === modulo.bambinoId) : undefined;
  return (
    <PaginaGestione titolo={t("famiglie.scheda")} indietro={ELENCO}>
      <h1>{famiglia.genitoreTutore}</h1>
      <dl className="dati">
        <dt>{t("famiglie.codice")}</dt>
        <dd>{famiglia.codice ?? "—"}</dd>
        <dt>{t("famiglie.villaggio")}</dt>
        <dd>{famiglia.villaggio}</dd>
        <dt>{t("famiglie.distretto")}</dt>
        <dd>{famiglia.distretto}</dd>
      </dl>
      {modificaFamiglia ? (
        <FormFamiglia titolo={t("famiglie.modifica")} iniziale={famiglia} invio={modifica} testoSalva={t("famiglie.salvaModifiche")} salva={(dati) => void salvaFamiglia(dati)}>
          <IonButton fill="clear" disabled={modifica.inCorso} onClick={() => setModificaFamiglia(false)}>
            {t("comune.annulla")}
          </IonButton>
        </FormFamiglia>
      ) : (
        <IonButton
          fill="outline"
          size="small"
          onClick={() => {
            setMessaggio(null);
            setModificaFamiglia(true);
          }}
        >
          {t("famiglie.modifica")}
        </IonButton>
      )}

      {messaggio && <Avviso tipo="successo">{messaggio}</Avviso>}
      {azione.errore && <Avviso tipo="errore">{azione.errore}</Avviso>}

      <section aria-labelledby="titolo-bambini">
        <h2 id="titolo-bambini">{t("famiglie.bambini.titolo")}</h2>
        {(famiglia.bambini ?? []).length === 0 ? (
          <p>{t("famiglie.bambini.nessuno")}</p>
        ) : (
          <table className="tabella">
            <thead>
              <tr>
                <th scope="col">{t("famiglie.codice")}</th>
                <th scope="col">{t("famiglie.bambini.nome")}</th>
                <th scope="col">{t("famiglie.bambini.dataNascita")}</th>
                <th scope="col">{t("famiglie.villaggio")}</th>
                <th scope="col">{t("famiglie.uscita.stato")}</th>
                <th scope="col" />
              </tr>
            </thead>
            <tbody>
              {(famiglia.bambini ?? []).map((b) => (
                <tr key={b.id}>
                  <td>{b.codice ?? t("famiglie.bambini.daConfermare")}</td>
                  <td>
                    {b.nome} {b.cognome ?? ""}
                  </td>
                  <td>{giorno(b.dataNascita)}</td>
                  <td>{b.villaggio}</td>
                  <td>
                    {b.stato === "attivo"
                      ? t("famiglie.uscita.attivo")
                      : t("famiglie.uscita.uscito", { data: b.uscitoIl ? giorno(b.uscitoIl) : "—", motivo: b.motivoUscita ?? "—" })}
                  </td>
                  <td>
                    <IonButton
                      size="small"
                      fill="outline"
                      aria-label={t("famiglie.bambini.modifica", { nome: b.nome })}
                      onClick={() => apriModulo({ tipo: "modifica", bambinoId: b.id })}
                    >
                      {t("famiglie.bambini.modificaBreve")}
                    </IonButton>
                    {b.stato === "attivo" && (
                      <IonButton
                        size="small"
                        fill="clear"
                        aria-label={t("famiglie.uscita.apriPer", { nome: b.nome })}
                        onClick={() => apriModulo({ tipo: "uscita", bambinoId: b.id })}
                      >
                        {t("famiglie.uscita.apri")}
                      </IonButton>
                    )}
                    {!b.codice && b.stato === "attivo" && (
                      <IonButton size="small" onClick={() => void confermaBambino(b)} disabled={azione.inCorso}>
                        {t("famiglie.bambini.conferma")}
                      </IonButton>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {scelto && modulo?.tipo === "modifica" && (
          <div className="gruppo">
            <h3>{t("famiglie.bambini.modifica", { nome: scelto.nome })}</h3>
            <FormBambino key={scelto.id} famigliaId={famiglia.id} bambino={scelto} salvato={() => void bambinoSalvato(t("famiglie.salvata"))} annulla={() => setModulo(null)} />
          </div>
        )}
        {scelto && modulo?.tipo === "uscita" && (
          <div className="gruppo">
            <h3>{t("famiglie.uscita.titolo", { nome: scelto.nome })}</h3>
            <FormUscita key={scelto.id} bambino={scelto} salvato={() => void bambinoSalvato(t("famiglie.uscita.salvata", { nome: scelto.nome }))} annulla={() => setModulo(null)} />
          </div>
        )}
        {modulo?.tipo === "nuovo" ? (
          <div className="gruppo">
            <h3>{t("famiglie.bambini.aggiungi")}</h3>
            <FormBambino famigliaId={famiglia.id} salvato={() => void bambinoSalvato(t("famiglie.bambini.aggiunto"))} annulla={() => setModulo(null)} />
          </div>
        ) : (
          <IonButton fill="outline" onClick={() => apriModulo({ tipo: "nuovo" })}>
            {t("famiglie.bambini.apriAggiunta")}
          </IonButton>
        )}
        {(famiglia.bambini ?? []).flatMap((b) => (b.codice ? [{ codice: b.codice, id: b.id, nome: b.nome }] : [])).map((b) => (
          // Il nome sopra ogni gruppo: così foto e pagelle non finiscono nella scheda del bambino sbagliato.
          <section key={b.id} className="gruppo" aria-labelledby={`contenuti-${b.codice}`}>
            <h3 id={`contenuti-${b.codice}`}>
              {b.nome} · {b.codice}
            </h3>
            <RichiesteBeneficiario codice={b.codice} titolo="h4" />
            {/* La chiave cambia con i consensi: dopo una revoca le foto si coprono subito. */}
            <FotoBambino key={consensiFoto} codice={b.codice} gestisci />
            <NotizieBambino codice={b.codice} />
            <PagelleBambino codice={b.codice} />
            {/* La chiave cambia con il consenso: dopo una revoca la sezione si richiude e i testi spariscono subito. */}
            <SaluteBambino key={`salute-${famiglia.consensi.salute}`} codice={b.codice} />
          </section>
        ))}
      </section>

      {famiglia.codice && <RichiesteBeneficiario codice={famiglia.codice} />}
      <FotoFamiglia key={`foto-${consensiFoto}`} id={famiglia.id} />

      <section aria-labelledby="titolo-consensi">
        <h2 id="titolo-consensi">{t("famiglie.consensoTitolo")}</h2>
        {ultimo ? (
          <p>
            {t("famiglie.ultimoModulo", { data: giorno(ultimo.firmatoIl), chi: ultimo.raccoltoDa })}{" "}
            <IonButton size="small" onClick={() => void apriScansione(ultimo.id)} disabled={azione.inCorso}>
              {t("famiglie.apriScansione")}
            </IonButton>
          </p>
        ) : (
          <p>{t("famiglie.nessunModulo")}</p>
        )}
        <table className="tabella">
          <tbody>
            {SCOPI.map((scopo) => (
              <tr key={scopo}>
                <th scope="row">{t(`famiglie.scopi.${scopo}`)}</th>
                <td>{famiglia.consensi[scopo] ? t("famiglie.stato.si") : t("famiglie.stato.no")}</td>
                <td>
                  {famiglia.consensi[scopo] && (
                    <IonButton size="small" fill="outline" onClick={() => void revoca(scopo)} disabled={azione.inCorso}>
                      {t("famiglie.revoca")}
                    </IonButton>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <h3>{t("famiglie.nuovoModulo")}</h3>
        <FormModulo famigliaId={famiglia.id} salvato={moduloSalvato} />
      </section>
    </PaginaGestione>
  );
}
