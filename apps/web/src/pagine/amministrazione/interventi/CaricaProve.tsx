import { IonButton } from "@ionic/react";
import { useId, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Avviso } from "../../../componenti/Avviso";
import { api, type Schemi } from "../../../servizi/api";
import { useInvio } from "../../../servizi/useInvio";

const MASSIMO = 20;

// Fino a 20 file in una volta, uno dopo l'altro. Se uno non riesce restano da caricare solo quelli mancanti (NFR-19).
export function CaricaProve({ interventoId, prova, aggiorna }: { interventoId: string; prova: Schemi["ProvaRisposta"]; aggiorna: (i: Schemi["InterventoRisposta"]) => void }) {
  const { t } = useTranslation();
  const idFile = useId();
  const campo = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File[]>([]);
  const [fatti, setFatti] = useState(0);
  const [inCorso, setInCorso] = useState(false);
  const [errori, setErrori] = useState<string[]>([]);
  const [messaggio, setMessaggio] = useState<string | null>(null);
  const { invia } = useInvio();
  const troppi = file.length > MASSIMO;

  async function carica() {
    setInCorso(true);
    setMessaggio(null);
    const falliti: File[] = [];
    for (const [indice, uno] of file.entries()) {
      setFatti(indice);
      const corpo = new FormData();
      corpo.append("file", uno);
      const esito = await invia(() => api.POST("/api/v1/interventi/{id}/prove/{provaId}/file", { params: { path: { id: interventoId, provaId: prova.id } }, body: corpo as never }));
      if (esito.ok && esito.data) aggiorna(esito.data);
      else falliti.push(uno);
    }
    const riusciti = file.length - falliti.length;
    if (riusciti) setMessaggio(t("interventi.caricati", { count: riusciti }));
    setErrori(falliti.map((f) => f.name));
    setFile(falliti);
    if (campo.current) campo.current.value = "";
    setInCorso(false);
  }

  return (
    <div>
      {messaggio && <Avviso tipo="successo">{messaggio}</Avviso>}
      {errori.length > 0 && !inCorso && <Avviso tipo="errore">{t("interventi.nonCaricati", { nomi: errori.join(", ") })}</Avviso>}
      <div className="campo-file">
        <label htmlFor={idFile}>{t("interventi.file", { nome: prova.nome })}</label>
        <input
          ref={campo}
          id={idFile}
          type="file"
          multiple
          disabled={inCorso}
          accept="image/jpeg,image/png,application/pdf"
          onChange={(e) => {
            setFile([...(e.target.files ?? [])]);
            setErrori([]);
            setMessaggio(null);
          }}
        />
      </div>
      {troppi && <Avviso tipo="errore">{t("interventi.troppi", { massimo: MASSIMO })}</Avviso>}
      {inCorso && <p role="status">{t("interventi.avanzamento", { fatti: fatti + 1, totale: file.length })}</p>}
      <IonButton size="small" disabled={!file.length || troppi || inCorso} onClick={() => void carica()}>
        {t(errori.length ? "interventi.riprova" : "interventi.carica", { count: file.length })}
      </IonButton>
    </div>
  );
}
