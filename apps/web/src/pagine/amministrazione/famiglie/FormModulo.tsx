import { IonButton, IonCheckbox } from "@ionic/react";
import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Avviso } from "../../../componenti/Avviso";
import { CampoTesto } from "../../../componenti/CampoTesto";
import { api, type Schemi } from "../../../servizi/api";
import { useInvio } from "../../../servizi/useInvio";
import { erroreScansione } from "./scansione";

type Famiglia = Schemi["FamigliaRisposta"];
const SCOPI = ["padrino", "pubblicazione", "compleanno", "salute"] as const;
type Scopo = (typeof SCOPI)[number];
const CASELLE_VUOTE: Record<Scopo, boolean> = { padrino: false, pubblicazione: false, compleanno: false, salute: false };

// Modulo firmato dalla famiglia: scansione più le quattro caselle come le ha segnate la famiglia (FR-CON-01).
// Una casella non segnata vale "no", come dice il PRD: per questo parte tutto da false.
export function FormModulo({ famigliaId, salvato }: { famigliaId: string; salvato: (famiglia: Famiglia) => void }) {
  const { t } = useTranslation();
  const [firmatoIl, setFirmatoIl] = useState("");
  const [raccoltoDa, setRaccoltoDa] = useState("");
  const [file, setFile] = useState<File | undefined>(undefined);
  const [caselle, setCaselle] = useState<Record<Scopo, boolean>>(CASELLE_VUOTE);
  const [erroreLocale, setErroreLocale] = useState<string | null>(null);
  const invio = useInvio();

  async function invia(evento: FormEvent) {
    evento.preventDefault();
    const problema = erroreScansione(file);
    if (problema) {
      setErroreLocale(t(`famiglie.errori.${problema}`));
      return;
    }
    setErroreLocale(null);

    // openapi-fetch invia un FormData così com'è: il file e le caselle come testo ("true" o "false").
    const corpo = new FormData();
    corpo.append("firmatoIl", firmatoIl);
    corpo.append("raccoltoDa", raccoltoDa.trim());
    corpo.append("scansione", file as File);
    for (const scopo of SCOPI) corpo.append(scopo, String(caselle[scopo]));

    const esito = await invio.invia(() =>
      api.POST("/api/v1/famiglie/{id}/moduli-consenso", { params: { path: { id: famigliaId } }, body: corpo as never }),
    );
    if (esito.ok && esito.data) {
      setFirmatoIl("");
      setRaccoltoDa("");
      setFile(undefined);
      setCaselle(CASELLE_VUOTE);
      salvato(esito.data);
    }
  }

  const errori = invio.campi;
  return (
    <form onSubmit={invia} noValidate aria-label={t("famiglie.nuovoModulo")}>
      <CampoTesto etichetta={t("famiglie.firmatoIl")} valore={firmatoIl} cambia={setFirmatoIl} name="firmatoIl" type="date" errore={errori.firmatoIl} />
      <CampoTesto etichetta={t("famiglie.raccoltoDa")} valore={raccoltoDa} cambia={setRaccoltoDa} name="raccoltoDa" maxlength={150} errore={errori.raccoltoDa} />

      <div className="campo-file">
        <label htmlFor="scansione-modulo">{t("famiglie.scansione")}</label>
        <input
          id="scansione-modulo"
          type="file"
          accept="application/pdf,image/jpeg,image/png"
          onChange={(evento) => setFile(evento.target.files?.[0])}
        />
      </div>

      <fieldset className="gruppo">
        <legend>{t("famiglie.caselle")}</legend>
        <div className="caselle-modulo">
          {SCOPI.map((scopo) => (
            <IonCheckbox
              key={scopo}
              labelPlacement="end"
              checked={caselle[scopo]}
              onIonChange={(evento) => setCaselle((attuali) => ({ ...attuali, [scopo]: evento.detail.checked }))}
            >
              {t(`famiglie.scopi.${scopo}`)}
            </IonCheckbox>
          ))}
        </div>
      </fieldset>

      {erroreLocale && <Avviso tipo="errore">{erroreLocale}</Avviso>}
      {invio.errore && <Avviso tipo="errore">{invio.errore}</Avviso>}
      <IonButton type="submit" disabled={invio.inCorso}>
        {t("famiglie.salvaModulo")}
      </IonButton>
    </form>
  );
}
