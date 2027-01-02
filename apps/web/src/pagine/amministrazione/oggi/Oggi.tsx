import { IonButton } from "@ionic/react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { Avviso } from "../../../componenti/Avviso";
import { Caricamento } from "../../../componenti/Caricamento";
import { PaginaGestione } from "../../../componenti/PaginaGestione";
import { api, type Schemi } from "../../../servizi/api";
import { dataLeggibile } from "../../../servizi/date";
import { inEuro } from "../../../servizi/importi";
import { useLettura } from "../../../servizi/useLettura";
import { AREA_GESTIONE } from "../../../sessione/PaginaAmministratore";
import { SCHEDE } from "../vista-insieme/ElencoVoce";

type Voce = Schemi["VoceFlussoRisposta"];
type Riga = Schemi["RigaVoceRisposta"];

// Dove si fa il lavoro, quando non basta aprire la scheda: le altre voci aprono il loro elenco.
const DOVE: Partial<Record<string, string>> = {
  donazioni_da_confermare: "/amministrazione/donazioni?stato=dichiarata",
  impegni_in_attesa: "/amministrazione/donazioni?stato=impegno",
  segnalazioni: "/amministrazione/donazioni",
  consegne_da_fare: "/amministrazione/consegna",
  adozioni_non_rinnovate: "/amministrazione/adozioni?vista=nonRinnovate",
};
const elenco = (voce: string) => DOVE[voce] ?? `/amministrazione/vista-insieme/${voce}`;
const CHI = ["amministratore", "volontario", "sostenitore"] as const;

// La prima pagina di chi amministra: che cosa aspetta una sua decisione e a che punto è il resto (AMM-07).
export default function Oggi() {
  const { t } = useTranslation();
  const { dati, errore } = useLettura(() => api.GET("/api/v1/flusso"), "flusso");
  const voci = dati?.passi.flatMap((p) => p.voci) ?? [];
  const mie = voci.filter((v) => v.chi === "amministratore" && v.numero > 0);
  const quante = (chi: string) => voci.filter((v) => v.chi === chi).reduce((somma, v) => somma + v.numero, 0);

  return (
    <PaginaGestione titolo={t("oggi.titolo")} indietro={AREA_GESTIONE}>
      <h1>{t("oggi.titolo")}</h1>
      {errore && <Avviso tipo="errore">{errore}</Avviso>}
      {!dati && !errore && <Caricamento testo={t("comune.caricamento")} />}
      {dati && (
        <>
          <ul className="oggi-chi" aria-label={t("oggi.chiTocca")}>
            {CHI.map((chi) => (
              <li key={chi} className={`chi-${chi}`}>
                <strong>{quante(chi)}</strong> {t(`oggi.chi.${chi}`)}
              </li>
            ))}
          </ul>

          <section aria-labelledby="oggi-tocca">
            <h2 id="oggi-tocca">{t("oggi.toccaATe")}</h2>
            {mie.length === 0 && <p>{t("oggi.niente")}</p>}
            <ul className="oggi-cose">
              {mie.map((v) => (
                <li key={v.voce}>
                  <h3>
                    <span className="oggi-numero">{v.numero}</span> {t(`vista.voci.${v.voce}`)}
                  </h3>
                  <p className="nota">{t(`oggi.cosaFare.${v.voce}`)}</p>
                  <ul>
                    {v.prime.map((r, i) => (
                      <RigaOggi key={`${r.id}-${i}`} riga={r} voce={v} />
                    ))}
                  </ul>
                  <IonButton size="small" fill="outline" routerLink={elenco(v.voce)} aria-label={t("oggi.apriVoce", { voce: t(`vista.voci.${v.voce}`) })}>
                    {t(v.numero > v.prime.length ? "oggi.apriTutte" : "oggi.apri", { count: v.numero })}
                  </IonButton>
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="oggi-flusso">
            <h2 id="oggi-flusso">{t("oggi.flusso")}</h2>
            <p>{t("oggi.spiegaFlusso")}</p>
            <ol className="oggi-passi">
              {dati.passi.map(({ passo, voci: delPasso }) => (
                <li key={passo}>
                  <h3>{t(`oggi.passi.${passo}.titolo`)}</h3>
                  <p className="nota">{t(`oggi.passi.${passo}.spiega`)}</p>
                  <ul>
                    {delPasso.map((v) => (
                      <li key={v.voce} className={v.numero > 0 ? `chi-${v.chi}` : "vuota"}>
                        <strong>{v.numero}</strong>
                        <span>
                          {v.numero > 0 ? <Link to={elenco(v.voce)}>{t(`vista.voci.${v.voce}`)}</Link> : t(`vista.voci.${v.voce}`)}
                          {v.numero > 0 && <small>{t(`oggi.tocca.${v.chi}`)}</small>}
                        </span>
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ol>
          </section>
        </>
      )}
    </PaginaGestione>
  );
}

function RigaOggi({ riga: { tipo, id, titolo, dettaglio, data, importoCentesimi }, voce }: { riga: Riga; voce: Voce }) {
  // Una donazione si conferma nel suo elenco, non nella scheda della persona.
  const dove = DOVE[voce.voce] ?? (tipo && id ? `/amministrazione/${SCHEDE[tipo]}/${id}` : null);
  return (
    <li>
      <span>
        {dove ? <Link to={dove}>{titolo}</Link> : titolo}
        <span className="nota">{[dettaglio, data && dataLeggibile(data)].filter(Boolean).join(" · ")}</span>
      </span>
      {importoCentesimi !== null && <strong>{inEuro(importoCentesimi)}</strong>}
    </li>
  );
}
