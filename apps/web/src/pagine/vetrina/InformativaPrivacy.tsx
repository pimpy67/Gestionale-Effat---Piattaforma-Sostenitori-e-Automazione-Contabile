import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { Avviso } from "../../componenti/Avviso";
import { PaginaModulo } from "../../componenti/PaginaModulo";
import informativa from "../../traduzioni/informativa.it.json";

interface Sezione {
  titolo: string;
  testo?: string[];
  punti?: string[];
  chiusura?: string;
}

// Informativa privacy (FR-REG-01, cap. 13.4). Il testo sta in traduzioni/informativa.it.json.
// Se cambia, vanno cambiate insieme la sua "versione" e INFORMATIVA_VERSIONE dell'API:
// così la presa visione si richiede di nuovo. Con "bozza": false sparisce l'avviso in cima.
export default function InformativaPrivacy() {
  const { t } = useTranslation();
  const sezioni: Sezione[] = informativa.sezioni;
  return (
    <PaginaModulo titolo={t("informativa.titolo")}>
      <h1>{t("informativa.titolo")}</h1>
      <p className="nota">{t("informativa.etichettaVersione", { versione: informativa.versione })}</p>
      {informativa.bozza && <Avviso tipo="attenzione">{t("informativa.avvisoBozza")}</Avviso>}
      <p>{t("informativa.introduzione")}</p>
      {sezioni.map((sezione) => (
        <section key={sezione.titolo}>
          <h2>{sezione.titolo}</h2>
          {sezione.testo?.map((paragrafo) => <p key={paragrafo}>{paragrafo}</p>)}
          {sezione.punti && (
            <ul>
              {sezione.punti.map((punto) => (
                <li key={punto}>{punto}</li>
              ))}
            </ul>
          )}
          {sezione.chiusura && <p>{sezione.chiusura}</p>}
        </section>
      ))}
      <p>
        <Link to="/benvenuto">{t("comune.tornaBenvenuto")}</Link>
      </p>
    </PaginaModulo>
  );
}
