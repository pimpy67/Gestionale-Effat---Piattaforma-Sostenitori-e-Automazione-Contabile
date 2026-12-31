import { useEffect, useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { Avviso } from "../../../componenti/Avviso";
import { Distintivo } from "../../../componenti/Distintivo";
import { api, type Schemi } from "../../../servizi/api";
import { inEuro } from "../../../servizi/importi";
import { useInvio } from "../../../servizi/useInvio";

const QUANTE = 100; // il massimo dell'API

// Le richieste di sostegno di un bambino o di una famiglia, dalla loro scheda (AMM-01).
export function RichiesteBeneficiario({ codice, titolo: Titolo = "h2" }: { codice: string; titolo?: "h2" | "h4" }) {
  const { t } = useTranslation();
  const idTitolo = useId();
  const [richieste, setRichieste] = useState<Schemi["RichiestaRisposta"][] | null>(null);
  const { invia: leggi, errore } = useInvio();

  useEffect(() => {
    let attuale = true;
    void leggi(() => api.GET("/api/v1/richieste", { params: { query: { beneficiario: codice, pageSize: QUANTE } } })).then((esito) => {
      if (attuale && esito.ok && esito.data) setRichieste(esito.data.items ?? []);
    });
    return () => {
      attuale = false;
    };
  }, [leggi, codice]);

  return (
    <section aria-labelledby={idTitolo}>
      <Titolo id={idTitolo}>{t("richieste.titolo")}</Titolo>
      {errore && <Avviso tipo="errore">{errore}</Avviso>}
      {richieste?.length === 0 && <p>{t("richieste.nessunaPer")}</p>}
      {richieste && richieste.length > 0 && (
        <ul>
          {richieste.map((r) => (
            <li key={r.id}>
              <Link to={`/amministrazione/richieste/${r.id}`}>{r.titolo}</Link>{" "}
              <span className="nota">{[r.categoria.nome, inEuro(r.costoCentesimi), r.codice].filter(Boolean).join(" · ")}</span> <Distintivo stato={r.stato}>{t(`richieste.stati.${r.stato}`)}</Distintivo>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
