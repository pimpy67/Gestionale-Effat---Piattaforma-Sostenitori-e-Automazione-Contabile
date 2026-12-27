import { IonButton } from "@ionic/react";
import { useId, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Avviso } from "../../componenti/Avviso";
import { CampoTesto } from "../../componenti/CampoTesto";
import { api, type Schemi } from "../../servizi/api";
import { oggi } from "../../servizi/date";
import { inCentesimi, perCampo } from "../../servizi/importi";
import { useInvio } from "../../servizi/useInvio";

const MASSIMO = 10 * 1024 * 1024;

// La quietanza della banca, con importo e data (FR-DON-01).
export function FormQuietanza({ donazione, caricata }: { donazione: Schemi["ImpegnoRisposta"]; caricata: (d: Schemi["DonazioneRisposta"]) => void }) {
  const { t } = useTranslation();
  const idFile = useId();
  const invio = useInvio();
  const [importo, setImporto] = useState(perCampo(donazione.importoCentesimi));
  const [data, setData] = useState(oggi());
  const [file, setFile] = useState<File | null>(null);
  const [errori, setErrori] = useState<{ importo?: string; file?: string }>({});

  async function invia(evento: FormEvent) {
    evento.preventDefault();
    const centesimi = inCentesimi(importo);
    const trovati = {
      importo: centesimi ? undefined : t("donazioni.quietanza.importoNonValido"),
      file: !file ? t("donazioni.quietanza.fileMancante") : file.size > MASSIMO ? t("donazioni.quietanza.fileGrande") : undefined,
    };
    setErrori(trovati);
    if (!centesimi || !file || trovati.file) return;
    const corpo = new FormData();
    corpo.append("importoCentesimi", String(centesimi));
    corpo.append("data", data);
    corpo.append("quietanza", file);
    const esito = await invio.invia(() => api.POST("/api/v1/donazioni/{id}/quietanza", { params: { path: { id: donazione.id } }, body: corpo as never }));
    if (esito.ok && esito.data) caricata(esito.data);
  }

  return (
    <form className="pagina-modulo" onSubmit={(e) => void invia(e)} noValidate aria-label={t("donazioni.quietanza.titolo")}>
      <h2>{t("donazioni.quietanza.titolo")}</h2>
      <p>{t("donazioni.quietanza.spiegazione")}</p>
      <CampoTesto etichetta={t("donazioni.quietanza.importo")} valore={importo} cambia={setImporto} name="importo" inputmode="decimal" errore={errori.importo ?? invio.campi.importoCentesimi} />
      <CampoTesto etichetta={t("donazioni.quietanza.data")} valore={data} cambia={setData} name="data" type="date" errore={invio.campi.data} />
      <div className="campo-file">
        <label htmlFor={idFile}>{t("donazioni.quietanza.file")}</label>
        <input id={idFile} type="file" accept="application/pdf,image/jpeg,image/png" aria-invalid={errori.file !== undefined} onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
        {errori.file && <p className="errore-campo">{errori.file}</p>}
      </div>
      {invio.errore && <Avviso tipo="errore">{invio.errore}</Avviso>}
      <IonButton type="submit" disabled={invio.inCorso}>
        {t("donazioni.quietanza.carica")}
      </IonButton>
    </form>
  );
}
