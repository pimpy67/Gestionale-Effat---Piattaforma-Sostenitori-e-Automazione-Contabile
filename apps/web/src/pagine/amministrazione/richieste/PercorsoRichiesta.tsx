import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { Avviso } from "../../../componenti/Avviso";
import { api, type Schemi } from "../../../servizi/api";
import { dataLeggibile } from "../../../servizi/date";
import { useLettura } from "../../../servizi/useLettura";
import type { Sezione } from "../menu";

type Percorso = Schemi["PercorsoRisposta"];

// Ogni tappa ha il colore della sezione in cui si svolge; le prime tre sono di "Famiglie e richieste".
const SEZIONI: Partial<Record<string, Sezione>> = { confermata: "donazioni", consegnata: "consegne", raccontata: "consegne" };

// A che punto è la richiesta, dalla bozza a ciò che vede chi ha donato, e che cosa si può fare adesso (AMM-01).
// "versione" cambia quando la richiesta cambia: il percorso si rilegge.
export function PercorsoRichiesta({ id, versione }: { id: string; versione: string }) {
  const { t } = useTranslation();
  const { dati, errore } = useLettura(() => api.GET("/api/v1/richieste/{id}/percorso", { params: { path: { id } } }), `${id}/${versione}`);
  if (errore) return <Avviso tipo="errore">{errore}</Avviso>;
  if (!dati?.tappe) return null;
  return (
    <section aria-labelledby="titolo-percorso">
      <h2 id="titolo-percorso">{t("percorso.titolo")}</h2>
      <ol className="percorso">
        {dati.tappe.map(({ tappa, stato, il }) => (
          <li key={tappa} className={`tappa-${stato}`} data-sezione={SEZIONI[tappa] ?? "beneficiari"} aria-current={stato === "adesso" ? "step" : undefined}>
            <strong>{t(`percorso.tappe.${tappa}${dati.bambinoAdottato && (tappa === "consegnata" || tappa === "raccontata") ? "Adozione" : ""}`)}</strong>
            <span className="nota">{il ? dataLeggibile(il) : t(`percorso.stati.${stato}`)}</span>
            {stato === "adesso" && <Adesso tappa={tappa} percorso={dati} />}
          </li>
        ))}
      </ol>
    </section>
  );
}

function Adesso({ tappa, percorso: { impegni, interventoId, prove, proveFatte, bambinoAdottato } }: { tappa: string; percorso: Percorso }) {
  const { t } = useTranslation();
  const dove =
    tappa === "sostenuta" && impegni > 0 ? "/amministrazione/donazioni?stato=impegno"
    : tappa === "confermata" ? "/amministrazione/donazioni?stato=dichiarata"
    : tappa === "consegnata" && interventoId ? `/amministrazione/interventi/${interventoId}`
    : tappa === "raccontata" && bambinoAdottato ? `/amministrazione/bambini/${bambinoAdottato}`
    : null;
  const testo = tappa === "sostenuta" && impegni > 0 ? t("percorso.adesso.promessa", { count: impegni }) : t(`percorso.adesso.${tappa}`, { prove, fatte: proveFatte });
  return dove ? <Link to={dove}>{testo}</Link> : <span>{testo}</span>;
}
