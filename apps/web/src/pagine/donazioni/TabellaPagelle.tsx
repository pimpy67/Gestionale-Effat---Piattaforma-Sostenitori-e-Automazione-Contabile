import { useTranslation } from "react-i18next";
import type { Schemi } from "../../servizi/api";
import { dataLeggibile } from "../../servizi/date";

// Le pagelle del bambino che sostengo, dalla più vecchia alla più recente (SOS-07 AC-11). Senza dati resta la data con il file.
export function TabellaPagelle({ pagelle, link }: { pagelle: Schemi["ContenutoRisposta"][]; link: Record<string, string> }) {
  const { t } = useTranslation();
  const voce = (nome: string) => t(`sostegni.pagelle.${nome}`);
  return (
    <table className="tabella tabella-pagelle">
      <caption>{voce("titolo")}</caption>
      <thead>
        <tr>
          {["periodo", "classe", "totale", "posizione", "dettagli"].map((c) => (
            <th scope="col" key={c}>
              {voce(c)}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {pagelle.map(({ id, data, pagella: p }) => (
          <tr key={id}>
            <th scope="row">
              {p ? t("sostegni.pagelle.trimestre", { numero: p.trimestre, anno: p.anno }) : dataLeggibile(data)}
              {p && <span className="nota"> {dataLeggibile(data)}</span>}
            </th>
            <td data-voce={voce("classe")}>{p?.classe ?? "—"}</td>
            <td data-voce={voce("totale")}>{p?.totale ? t("sostegni.pagelle.su", { valore: p.totale.punti, massimo: p.totale.massimo }) : "—"}</td>
            <td data-voce={voce("posizione")}>{p?.posizione ? (p.alunni ? t("sostegni.pagelle.su", { valore: p.posizione, massimo: p.alunni }) : p.posizione) : "—"}</td>
            <td>
              {p && (p.voti.length > 0 || p.commento) && (
                <details>
                  <summary>{voce("voti")}</summary>
                  <ul>
                    {p.voti.map((v, i) => (
                      <li key={i}>{t("sostegni.pagelle.voto", v)}</li>
                    ))}
                  </ul>
                  {p.commento && <p>{t("sostegni.pagelle.commento", { testo: p.commento })}</p>}
                </details>
              )}
              {link[id] && (
                <a href={link[id]} target="_blank" rel="noopener noreferrer">
                  {t("sostegni.contenuti.apriPagella")}
                </a>
              )}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
