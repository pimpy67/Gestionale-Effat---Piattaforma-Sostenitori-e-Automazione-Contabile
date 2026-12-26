import { IonButton } from "@ionic/react";
import { useEffect, useId, useState, type FormEvent, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Avviso } from "../../../componenti/Avviso";
import { CampoTesto } from "../../../componenti/CampoTesto";
import { api, type Schemi } from "../../../servizi/api";
import { inCentesimi, inEuro, perCampo } from "../../../servizi/importi";
import { useInvio } from "../../../servizi/useInvio";
import { SceltaBeneficiario, type Beneficiario } from "./SceltaBeneficiario";

type Categoria = Schemi["CategoriaRisposta"];
export type DatiRichiesta = Pick<Schemi["CreaRichiestaDto"], "categoriaId" | "titolo" | "storia" | "costoCentesimi">;

interface Proprieta {
  titolo: string;
  iniziale?: Schemi["RichiestaRisposta"]; // assente = richiesta nuova, e si sceglie il beneficiario
  invio: Pick<ReturnType<typeof useInvio>, "inCorso" | "errore" | "campi">;
  testoSalva: string;
  salva: (dati: DatiRichiesta, beneficiario: Beneficiario | null) => void;
  segnalaModifiche?: (daSalvare: boolean) => void; // true finché ci sono modifiche non salvate
  children?: ReactNode;
}

// I campi di una richiesta di sostegno (AMM-01, FR-CAT-01), per crearla e per correggerla.
export function FormRichiesta({ titolo: titoloModulo, iniziale, invio, testoSalva, salva, segnalaModifiche, children }: Proprieta) {
  const { t } = useTranslation();
  const [beneficiario, setBeneficiario] = useState<Beneficiario | null>(null);
  const [categoriaId, setCategoriaId] = useState(iniziale?.categoria.id ?? "");
  const [titolo, setTitolo] = useState(iniziale?.titolo ?? "");
  const [storia, setStoria] = useState(iniziale?.storia ?? "");
  const [costo, setCosto] = useState(perCampo(iniziale?.costoCentesimi ?? null));
  const [categorie, setCategorie] = useState<Categoria[]>([]);
  const [errori, setErrori] = useState<{ beneficiario?: string; categoria?: string; titolo?: string; costo?: string }>({});
  const { invia: leggi, errore: erroreCategorie } = useInvio();
  const congelata = iniziale?.stato === "sostenuta"; // dopo il primo pagamento costo e categoria non si cambiano (FR-INT-04)
  const idCategoria = useId();
  const idStoria = useId();
  const categoriaIniziale = iniziale?.categoria.id;

  // Una categoria nascosta non si propone, a meno che la bozza non la usi già.
  useEffect(() => {
    let attuale = true;
    void leggi(() => api.GET("/api/v1/categorie", { params: { query: { nascoste: true } } })).then((esito) => {
      if (attuale && esito.ok && esito.data) setCategorie(esito.data.filter((c) => c.tipo === "richiesta_personale" && (c.inVetrina || c.id === categoriaIniziale)));
    });
    return () => {
      attuale = false;
    };
  }, [leggi, categoriaIniziale]);

  const daSalvare =
    iniziale !== undefined &&
    (categoriaId !== iniziale.categoria.id || titolo.trim() !== iniziale.titolo || storia.trim() !== iniziale.storia || inCentesimi(costo) !== iniziale.costoCentesimi);
  useEffect(() => segnalaModifiche?.(daSalvare), [segnalaModifiche, daSalvare]);

  const listinoDi = (id: string) => perCampo(categorie.find((c) => c.id === id)?.costoListinoCentesimi ?? null);

  // Il listino è il valore iniziale (FR-INT-04): un costo scritto a mano non si sovrascrive.
  function cambiaCategoria(id: string) {
    if (costo === "" || costo === listinoDi(categoriaId)) setCosto(listinoDi(id));
    setCategoriaId(id);
  }

  function invia(evento: FormEvent) {
    evento.preventDefault();
    const costoCentesimi = inCentesimi(costo);
    const trovati = {
      beneficiario: iniziale || beneficiario ? undefined : t("richieste.beneficiarioMancante"),
      categoria: categoriaId ? undefined : t("richieste.categoriaMancante"),
      titolo: titolo.trim() ? undefined : t("richieste.titoloMancante"),
      costo: costoCentesimi ? undefined : t("richieste.costoNonValido"),
    };
    setErrori(trovati);
    if (!costoCentesimi || trovati.beneficiario || trovati.categoria || trovati.titolo) return;
    salva({ categoriaId, titolo: titolo.trim(), storia: storia.trim(), costoCentesimi }, beneficiario);
  }

  return (
    <form className="pagina-modulo" onSubmit={invia} noValidate aria-label={titoloModulo}>
      {!iniziale && <SceltaBeneficiario scelto={beneficiario} scegli={setBeneficiario} errore={errori.beneficiario} />}
      <div className="campo-file">
        <label htmlFor={idCategoria}>{t("richieste.categoria")}</label>
        <select
          id={idCategoria}
          value={categoriaId}
          onChange={(e) => cambiaCategoria(e.target.value)}
          disabled={congelata}
          aria-invalid={errori.categoria !== undefined}
          aria-describedby={errori.categoria ? `${idCategoria}-errore` : undefined}
        >
          <option value="">{t("richieste.scegliCategoria")}</option>
          {categorie.map((c) => (
            <option key={c.id} value={c.id}>
              {c.nome}
            </option>
          ))}
        </select>
        {errori.categoria && (
          <p id={`${idCategoria}-errore`} className="errore-campo">
            {errori.categoria}
          </p>
        )}
      </div>
      {erroreCategorie && <Avviso tipo="errore">{erroreCategorie}</Avviso>}
      {congelata ? (
        <p>
          {t("richieste.costo")}: <strong>{inEuro(iniziale.costoCentesimi)}</strong>
        </p>
      ) : (
        <CampoTesto etichetta={t("richieste.costoEuro")} valore={costo} cambia={setCosto} name="costoCentesimi" inputmode="decimal" aiuto={t("richieste.aiutoCosto")} errore={errori.costo ?? invio.campi.costoCentesimi} />
      )}
      <CampoTesto etichetta={t("richieste.nomeTitolo")} valore={titolo} cambia={setTitolo} name="titolo" maxlength={150} aiuto={t("richieste.aiutoTitolo")} errore={errori.titolo ?? invio.campi.titolo} />
      <div className="campo-file">
        <label htmlFor={idStoria}>{t("richieste.storia")}</label>
        <textarea id={idStoria} rows={6} maxLength={5000} value={storia} onChange={(e) => setStoria(e.target.value)} aria-describedby={`${idStoria}-nota`} />
      </div>
      <p id={`${idStoria}-nota`} className="nota">
        {t("richieste.notaStoria")}
      </p>
      {invio.errore && <Avviso tipo="errore">{invio.errore}</Avviso>}
      {children}
      <IonButton type="submit" disabled={invio.inCorso}>
        {testoSalva}
      </IonButton>
    </form>
  );
}
