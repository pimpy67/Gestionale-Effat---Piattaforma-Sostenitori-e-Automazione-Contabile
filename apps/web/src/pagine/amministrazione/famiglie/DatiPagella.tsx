import { IonButton } from "@ionic/react";
import { useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { Avviso } from "../../../componenti/Avviso";
import { api, type Schemi } from "../../../servizi/api";
import { useInvio } from "../../../servizi/useInvio";

type Dati = Schemi["PagellaRisposta"];
type Riga = { materia: string; voto: string; massimo: string };

const VUOTA: Riga = { materia: "", voto: "", massimo: "100" };
const numero = (testo: string) => (testo.trim() === "" ? null : Number(testo));

// I dati letti da una pagella (FR-FOTO-02): li scrive solo l'amministratore. Il totale lo calcola l'API.
// "esempio" è un'altra pagella dello stesso bambino: le materie sono quasi sempre le stesse, e così non si riscrivono.
export function DatiPagella({ id, dati, esempio, chiudi, fatto }: { id: string; dati: Dati | null; esempio: Dati | null; chiudi: () => void; fatto: () => Promise<void> }) {
  const { t } = useTranslation();
  const { invia, inCorso, errore } = useInvio();
  const idCampo = useId();
  const [campi, setCampi] = useState({
    anno: String(dati?.anno ?? ""),
    trimestre: String(dati?.trimestre ?? 1),
    classe: dati?.classe ?? "",
    posizione: String(dati?.posizione ?? ""),
    alunni: String(dati?.alunni ?? ""),
    commento: dati?.commento ?? "",
  });
  const [voti, setVoti] = useState<Riga[]>(() => {
    if (dati) return dati.voti.map((v) => ({ materia: v.materia, voto: String(v.voto), massimo: String(v.massimo) }));
    return esempio?.voti.length ? esempio.voti.map((v) => ({ materia: v.materia, voto: "", massimo: String(v.massimo) })) : [VUOTA];
  });
  const scritti = voti.filter((v) => v.materia.trim() !== "" && v.voto.trim() !== "");

  async function salva() {
    const pagella = {
      anno: Number(campi.anno),
      trimestre: Number(campi.trimestre) as 1 | 2 | 3,
      classe: campi.classe.trim() || null,
      posizione: numero(campi.posizione),
      alunni: numero(campi.alunni),
      commento: campi.commento.trim() || null,
      voti: scritti.map((v) => ({ materia: v.materia.trim(), voto: Number(v.voto), massimo: Number(v.massimo) })),
    };
    const esito = await invia(() => api.PATCH("/api/v1/media/{id}", { params: { path: { id } }, body: { pagella } }));
    if (!esito.ok) return;
    await fatto();
    chiudi();
  }

  const campo = (nome: "anno" | "classe" | "posizione" | "alunni", tipo: "number" | "text") => (
    <div className="campo-file">
      <label htmlFor={`${idCampo}-${nome}`}>{t(`famiglie.pagelle.dati.${nome}`)}</label>
      <input id={`${idCampo}-${nome}`} type={tipo} min={tipo === "number" ? 1 : undefined} maxLength={40} value={campi[nome]} onChange={(e) => setCampi({ ...campi, [nome]: e.target.value })} />
    </div>
  );
  const cambiaVoto = (i: number, cambio: Partial<Riga>) => setVoti(voti.map((v, j) => (i === j ? { ...v, ...cambio } : v)));

  return (
    <form
      aria-label={t("famiglie.pagelle.dati.titolo")}
      className="dati-pagella"
      onSubmit={(e) => {
        e.preventDefault();
        void salva();
      }}
    >
      <div className="campi-pagella">
        {campo("anno", "number")}
        <div className="campo-file">
          <label htmlFor={`${idCampo}-trimestre`}>{t("famiglie.pagelle.dati.trimestre")}</label>
          <select id={`${idCampo}-trimestre`} value={campi.trimestre} onChange={(e) => setCampi({ ...campi, trimestre: e.target.value })}>
            {[1, 2, 3].map((n) => (
              <option key={n} value={n}>
                {n}°
              </option>
            ))}
          </select>
        </div>
        {campo("classe", "text")}
        {campo("posizione", "number")}
        {campo("alunni", "number")}
      </div>
      <ul className="voti-pagella">
        {voti.map((v, i) => (
          <li key={i}>
            {(["materia", "voto", "massimo"] as const).map((nome) => (
              <div className="campo-file" key={nome}>
                <label htmlFor={`${idCampo}-${nome}-${i}`}>{t(`famiglie.pagelle.dati.${nome}`, { numero: i + 1 })}</label>
                <input id={`${idCampo}-${nome}-${i}`} type={nome === "materia" ? "text" : "number"} min={nome === "massimo" ? 1 : 0} maxLength={80} value={v[nome]} onChange={(e) => cambiaVoto(i, { [nome]: e.target.value })} />
              </div>
            ))}
            <IonButton size="small" fill="clear" aria-label={t("famiglie.pagelle.dati.togliDi", { numero: i + 1 })} onClick={() => setVoti(voti.filter((_, j) => j !== i))}>
              {t("famiglie.pagelle.dati.togli")}
            </IonButton>
          </li>
        ))}
      </ul>
      {voti.length < 20 && (
        <IonButton size="small" fill="outline" onClick={() => setVoti([...voti, VUOTA])}>
          {t("famiglie.pagelle.dati.aggiungi")}
        </IonButton>
      )}
      <div className="campo-file">
        <label htmlFor={`${idCampo}-commento`}>{t("famiglie.pagelle.dati.commento")}</label>
        <textarea id={`${idCampo}-commento`} rows={2} maxLength={500} value={campi.commento} onChange={(e) => setCampi({ ...campi, commento: e.target.value })} />
      </div>
      <p className="nota">{t("famiglie.pagelle.dati.nota")}</p>
      {errore && <Avviso tipo="errore">{errore}</Avviso>}
      <IonButton size="small" type="submit" disabled={!campi.anno || inCorso}>
        {t("famiglie.pagelle.dati.salva")}
      </IonButton>
      <IonButton size="small" fill="clear" onClick={chiudi}>
        {t("comune.annulla")}
      </IonButton>
    </form>
  );
}
