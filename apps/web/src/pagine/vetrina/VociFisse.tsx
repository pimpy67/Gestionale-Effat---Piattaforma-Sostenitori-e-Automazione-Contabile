import { IonButton } from "@ionic/react";
import { useId, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import type { Schemi } from "../../servizi/api";
import { inCentesimi, inEuro } from "../../servizi/importi";
import { useLinkFoto } from "../../servizi/useLinkFoto";
import { FotoVetrina } from "./FotoVetrina";
import type { UsoSelezione } from "./useSelezione";

type Categoria = Schemi["CategoriaRisposta"];
const QUANTI_MASSIMO = 100;

// I bisogni sempre presenti, che non si esauriscono (FR-CAT-01): materassi, scarpe, animali…
// Le categorie dello stesso gruppo, come le specie degli animali, stanno insieme.
export function VociFisse({ categorie, uso }: { categorie: Categoria[]; uso: UsoSelezione }) {
  const { t } = useTranslation();
  const link = useLinkFoto(idFoto(categorie));
  const gruppi = new Map<string | null, Categoria[]>();
  for (const c of categorie) gruppi.set(c.gruppo, [...(gruppi.get(c.gruppo) ?? []), c]);
  if (categorie.length === 0) return null;

  return (
    <section>
      <h2>{t("vociFisse.titolo")}</h2>
      <p>{t("vociFisse.spiegazione")}</p>
      {[...gruppi].map(([gruppo, voci]) => (
        <div key={gruppo ?? ""}>
          {gruppo && <h3>{gruppo}</h3>}
          <ul className="schede-vetrina schede-voci">
            {voci.map((c) => (
              <li key={c.id}>
                <VoceFissa categoria={c} uso={uso} url={link[c.fotoId ?? ""]} />
              </li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}

// Gli aiuti che l'amministratore mette in cima alla vetrina fino a una data (FR-CAT-02).
export function InEvidenza({ categorie, uso }: { categorie: Categoria[]; uso: UsoSelezione }) {
  const { t } = useTranslation();
  const id = useId();
  const link = useLinkFoto(idFoto(categorie));
  if (categorie.length === 0) return null;
  return (
    <section aria-labelledby={id}>
      <h2 id={id}>{t("vociFisse.inEvidenza")}</h2>
      <ul className="schede-vetrina schede-voci in-evidenza">
        {categorie.map((c) => (
          <li key={c.id}>
            <VoceFissa categoria={c} uso={uso} url={link[c.fotoId ?? ""]} />
          </li>
        ))}
      </ul>
    </section>
  );
}

const idFoto = (categorie: Categoria[]) => categorie.flatMap((c) => c.fotoId ?? []);

function VoceFissa({ categoria, uso, url }: { categoria: Categoria; uso: UsoSelezione; url: string | undefined }) {
  const { t } = useTranslation();
  const id = useId();
  const listino = categoria.costoListinoCentesimi;
  const [testo, setTesto] = useState(listino === null ? "" : "1");
  const nelCarrello = uso.selezione?.carrello.voci.find((v) => v.voce === categoria.id)?.importoCentesimi;

  // "Quanti" serve solo a calcolare l'importo: le unità non si salvano (SOS-03 AC-08).
  const quanti = /^\d{1,3}$/.test(testo.trim()) ? Number(testo) : 0;
  const importo = listino === null ? inCentesimi(testo) || null : quanti >= 1 && quanti <= QUANTI_MASSIMO ? quanti * listino : null;

  function invia(evento: FormEvent) {
    evento.preventDefault();
    if (importo !== null) void uso.metti(categoria.id, importo);
  }

  return (
    <form onSubmit={invia} noValidate aria-label={categoria.nome}>
      <FotoVetrina url={url} descrizione="" senzaFoto={!categoria.fotoId} />
      <div className="etichetta">
        <strong>{categoria.nome}</strong>
        {categoria.frase && <p>{categoria.frase}</p>}
        <p className="costo">
          {listino === null ? t("vociFisse.libero") : <strong>{inEuro(listino)}</strong>}
          {listino !== null && importo !== null && quanti > 1 && ` ${t("vociFisse.totale", { importo: inEuro(importo) })}`}
        </p>
        {uso.attiva && (
          <>
            <div className="quanti">
              <label htmlFor={id}>{t(listino === null ? "vociFisse.importo" : "vociFisse.quanti")}</label>
              <input id={id} type="text" inputMode={listino === null ? "decimal" : "numeric"} autoComplete="off" value={testo} onChange={(e) => setTesto(e.target.value)} />
              <IonButton type="submit" size="small" color="secondary" disabled={uso.inCorso || importo === null} aria-label={t("vociFisse.metti", { nome: categoria.nome })}>
                {t("carrello.metti")}
              </IonButton>
            </div>
            <p role="status">
              {nelCarrello && (
                <>
                  {t("vociFisse.nelCarrello", { importo: inEuro(nelCarrello) })} <Link to="/carrello">{t("carrello.vai")}</Link>
                </>
              )}
            </p>
          </>
        )}
      </div>
    </form>
  );
}
