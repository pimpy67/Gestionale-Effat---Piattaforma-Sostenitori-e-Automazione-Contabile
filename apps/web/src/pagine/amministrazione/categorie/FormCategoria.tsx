import { IonButton, IonCheckbox } from "@ionic/react";
import { useEffect, useId, useState, type FormEvent, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Avviso } from "../../../componenti/Avviso";
import { CampoTesto } from "../../../componenti/CampoTesto";
import { api, type Schemi } from "../../../servizi/api";
import { inCentesimi, perCampo } from "../../../servizi/importi";
import { useInvio } from "../../../servizi/useInvio";

type Categoria = Schemi["CategoriaRisposta"];
type Capitolo = Schemi["CapitoloRisposta"];
type Tipo = Categoria["tipo"];
export type DatiCategoria = Omit<Categoria, "id" | "vociChecklist" | "fotoId" | "inEvidenza">;

const TIPI: readonly Tipo[] = ["richiesta_personale", "voce_fissa", "solo_social"];

interface Proprieta {
  titolo: string;
  iniziale?: Categoria; // assente = categoria nuova
  invio: Pick<ReturnType<typeof useInvio>, "inCorso" | "errore" | "campi">;
  testoSalva: string;
  salva: (dati: DatiCategoria) => void;
  children?: ReactNode; // altri pulsanti o avvisi, prima del salvataggio
}

// I campi di una categoria (FR-CAT-01, FR-INT-04), usati sia per crearla sia per modificarla.
export function FormCategoria({ titolo, iniziale, invio, testoSalva, salva, children }: Proprieta) {
  const { t } = useTranslation();
  const [nome, setNome] = useState(iniziale?.nome ?? "");
  const [gruppo, setGruppo] = useState(iniziale?.gruppo ?? "");
  const [tipo, setTipo] = useState<Tipo>(iniziale?.tipo ?? "richiesta_personale");
  const [costo, setCosto] = useState(perCampo(iniziale?.costoListinoCentesimi ?? null));
  const [capitoloId, setCapitoloId] = useState(iniziale?.capitoloId ?? "");
  const [inVetrina, setInVetrina] = useState(iniziale?.inVetrina ?? true);
  const [adozione, setAdozione] = useState(iniziale?.adozione ?? false);
  const [frase, setFrase] = useState(iniziale?.frase ?? "");
  const [finoAl, setFinoAl] = useState(iniziale?.inEvidenzaFinoAl ?? "");
  const [capitoli, setCapitoli] = useState<Capitolo[]>([]);
  const [errori, setErrori] = useState<{ nome?: string; costo?: string; capitolo?: string }>({});
  const { invia: leggi, errore: erroreCapitoli } = useInvio();
  const idTipo = useId();
  const idCapitolo = useId();
  const idFinoAl = useId();

  useEffect(() => {
    let attuale = true;
    void leggi(() => api.GET("/api/v1/capitoli")).then((esito) => {
      if (attuale && esito.ok && esito.data) setCapitoli(esito.data);
    });
    return () => {
      attuale = false;
    };
  }, [leggi]);

  function invia(evento: FormEvent) {
    evento.preventDefault();
    const costoListinoCentesimi = inCentesimi(costo);
    const trovati = {
      nome: nome.trim() ? undefined : t("categorie.nomeMancante"),
      costo: costoListinoCentesimi === undefined || costoListinoCentesimi === 0 ? t("categorie.costoNonValido") : undefined,
      capitolo: capitoloId ? undefined : t("categorie.capitoloMancante"),
    };
    setErrori(trovati);
    if (costoListinoCentesimi === undefined || trovati.costo || trovati.nome || trovati.capitolo) return;
    const fissa = tipo === "voce_fissa"; // frase ed evidenza si vedono solo sugli aiuti sempre disponibili
    salva({
      nome: nome.trim(),
      gruppo: gruppo.trim() || null,
      tipo,
      costoListinoCentesimi,
      capitoloId,
      inVetrina,
      adozione: adozione && tipo === "richiesta_personale",
      frase: (fissa && frase.trim()) || null,
      inEvidenzaFinoAl: (fissa && finoAl) || null,
    });
  }

  return (
    <form className="pagina-modulo" onSubmit={invia} noValidate aria-label={titolo}>
      <CampoTesto etichetta={t("categorie.nome")} valore={nome} cambia={setNome} name="nome" maxlength={120} errore={errori.nome ?? invio.campi.nome} />
      <CampoTesto etichetta={t("categorie.gruppo")} valore={gruppo} cambia={setGruppo} name="gruppo" maxlength={120} aiuto={t("categorie.aiutoGruppo")} errore={invio.campi.gruppo} />
      <div className="campo-file">
        <label htmlFor={idTipo}>{t("categorie.tipo")}</label>
        <select id={idTipo} value={tipo} onChange={(e) => setTipo(e.target.value as Tipo)}>
          {TIPI.map((valore) => (
            <option key={valore} value={valore}>
              {t(`categorie.tipi.${valore}`)}
            </option>
          ))}
        </select>
      </div>
      <div className="campo-file">
        <label htmlFor={idCapitolo}>{t("categorie.capitolo")}</label>
        <select
          id={idCapitolo}
          value={capitoloId}
          onChange={(e) => setCapitoloId(e.target.value)}
          aria-invalid={errori.capitolo !== undefined}
          aria-describedby={errori.capitolo ? `${idCapitolo}-errore` : undefined}
        >
          <option value="">{t("categorie.scegliCapitolo")}</option>
          {capitoli.map((c) => (
            <option key={c.id} value={c.id}>
              {c.nome}
            </option>
          ))}
        </select>
        {errori.capitolo && (
          <p id={`${idCapitolo}-errore`} className="errore-campo">
            {errori.capitolo}
          </p>
        )}
      </div>
      {erroreCapitoli && <Avviso tipo="errore">{erroreCapitoli}</Avviso>}
      <CampoTesto
        etichetta={t("categorie.costoEuro")}
        valore={costo}
        cambia={setCosto}
        name="costoListinoCentesimi"
        inputmode="decimal"
        aiuto={t("categorie.aiutoCosto")}
        errore={errori.costo ?? invio.campi.costoListinoCentesimi}
      />
      <IonCheckbox className="casella-modulo" labelPlacement="end" justify="start" checked={inVetrina} onIonChange={(e) => setInVetrina(e.detail.checked)}>
        {t("categorie.inVetrina")}
      </IonCheckbox>
      <p className="nota">{t("categorie.notaVetrina")}</p>
      {tipo === "voce_fissa" && (
        <>
          <CampoTesto etichetta={t("categorie.frase")} valore={frase} cambia={setFrase} name="frase" maxlength={160} aiuto={t("categorie.aiutoFrase")} errore={invio.campi.frase} />
          <div className="campo-file">
            <label htmlFor={idFinoAl}>{t("categorie.inEvidenza")}</label>
            <input id={idFinoAl} type="date" value={finoAl} onChange={(e) => setFinoAl(e.target.value)} aria-describedby={`${idFinoAl}-nota`} />
          </div>
          <p id={`${idFinoAl}-nota`} className="nota">
            {t("categorie.notaEvidenza")}
          </p>
        </>
      )}
      {tipo === "richiesta_personale" && (
        <>
          <IonCheckbox className="casella-modulo" labelPlacement="end" justify="start" checked={adozione} onIonChange={(e) => setAdozione(e.detail.checked)}>
            {t("categorie.adozione")}
          </IonCheckbox>
          <p className="nota">{t("categorie.notaAdozione")}</p>
        </>
      )}
      {invio.errore && <Avviso tipo="errore">{invio.errore}</Avviso>}
      {children}
      <IonButton type="submit" disabled={invio.inCorso}>
        {testoSalva}
      </IonButton>
    </form>
  );
}
