import { IonButton } from "@ionic/react";
import { useRef, useState, type RefObject } from "react";
import { useTranslation } from "react-i18next";
import { useSearchParams } from "react-router-dom";
import { Avviso } from "../../../componenti/Avviso";
import { Caricamento } from "../../../componenti/Caricamento";
import { PaginaGestione } from "../../../componenti/PaginaGestione";
import { api, type Schemi } from "../../../servizi/api";
import { dataLeggibile } from "../../../servizi/date";
import { inEuro } from "../../../servizi/importi";
import { useLettura } from "../../../servizi/useLettura";
import { AREA_GESTIONE } from "../../../sessione/PaginaAmministratore";
import { sezioneDelPasso } from "../menu";
import { SCHEDE } from "../vista-insieme/ElencoVoce";

type Voce = Schemi["VoceFlussoRisposta"];
type Riga = Schemi["RigaVoceRisposta"];
type VoceDelPasso = Voce & { passo: string };

// Dove si fa il lavoro, quando non basta aprire la scheda: le altre voci aprono il loro elenco.
const DOVE: Partial<Record<string, string>> = {
  donazioni_da_confermare: "/amministrazione/donazioni?stato=dichiarata",
  impegni_in_attesa: "/amministrazione/donazioni?stato=impegno",
  segnalazioni: "/amministrazione/donazioni",
  consegne_da_fare: "/amministrazione/consegna",
  adozioni_non_rinnovate: "/amministrazione/adozioni?vista=nonRinnovate",
};
const elenco = (voce: string) => DOVE[voce] ?? `/amministrazione/vista-insieme/${voce}`;
const scheda = ({ tipo, id }: Riga) => (tipo && id ? `/amministrazione/${SCHEDE[tipo]}/${id}` : null);
const CHI = ["amministratore", "volontario", "sostenitore"] as const;
const somma = (voci: Voce[]) => voci.reduce((totale, v) => totale + v.numero, 0);

// La prima pagina di chi amministra: i sette passi in alto, sotto ciò che è fermo e il suo dettaglio (AMM-07).
// Senza un passo scelto mostra solo ciò che aspetta l'amministratore.
export default function Oggi() {
  const { t } = useTranslation();
  const { dati, errore } = useLettura(() => api.GET("/api/v1/flusso"), "flusso");
  const [parametri, setParametri] = useSearchParams();
  const [scelta, setScelta] = useState<string | null>(null);
  const dettaglio = useRef<HTMLElement>(null);

  const passi = dati?.passi ?? [];
  const passo = passi.find((p) => p.passo === parametri.get("passo"))?.passo ?? null;
  const tutte: VoceDelPasso[] = passi.flatMap((p) => p.voci.map((v) => ({ ...v, passo: p.passo })));
  const voci = tutte.filter((v) => v.numero > 0 && (passo ? v.passo === passo : v.chi === "amministratore"));
  const righe = voci.flatMap((voce) => voce.prime.map((riga, i) => ({ chiave: `${voce.voce}-${riga.id ?? ""}-${i}`, voce, riga })));
  const aperta = righe.find((r) => r.chiave === scelta) ?? righe[0];

  const scegliPasso = (nuovo: string | null) => {
    setScelta(null);
    setParametri(nuovo ? { passo: nuovo } : {}, { replace: true });
  };
  // Dal telefono il dettaglio sta sotto l'elenco: toccando una riga ci si arriva.
  const apri = (chiave: string) => {
    setScelta(chiave);
    if (window.matchMedia("(max-width: 63.99rem)").matches) requestAnimationFrame(() => dettaglio.current?.focus());
  };

  return (
    <PaginaGestione titolo={t("oggi.titolo")} indietro={AREA_GESTIONE}>
      <h1>{t("oggi.titolo")}</h1>
      {errore && <Avviso tipo="errore">{errore}</Avviso>}
      {!dati && !errore && <Caricamento testo={t("comune.caricamento")} />}
      {dati && (
        <>
          <ul className="oggi-chi" aria-label={t("oggi.chiTocca")}>
            {CHI.map((chi) => (
              <li key={chi} className={`chi chi-${chi}`}>
                <strong>{somma(tutte.filter((v) => v.chi === chi))}</strong> {t(`oggi.chi.${chi}`)}
              </li>
            ))}
          </ul>
          <p className="nota">{t("oggi.spiega")}</p>
          <ol className="binario" aria-label={t("cornice.passi")}>
            {passi.map((p) => {
              const mie = somma(p.voci.filter((v) => v.chi === "amministratore"));
              const quante = somma(p.voci);
              return (
                <li key={p.passo} data-sezione={sezioneDelPasso(p.passo)}>
                  <button type="button" className={mie > 0 ? "con-mie" : quante > 0 ? "con-altre" : ""} aria-pressed={passo === p.passo} onClick={() => scegliPasso(passo === p.passo ? null : p.passo)}>
                    <span className="pallino">{quante}</span> <span>{t(`oggi.passi.${p.passo}.titolo`)}</span> {mie > 0 && <small>{t("oggi.ate", { count: mie })}</small>}
                  </button>
                </li>
              );
            })}
          </ol>

          <div className="due-colonne">
            <section aria-labelledby="oggi-elenco">
              <div className="testata-elenco">
                <h2 id="oggi-elenco">{t(passo ? `oggi.passi.${passo}.titolo` : "oggi.toccaATe")}</h2>
                {passo && (
                  <IonButton size="small" fill="outline" onClick={() => scegliPasso(null)}>
                    {t("oggi.tuttiIPassi")}
                  </IonButton>
                )}
              </div>
              {passo && <p className="nota">{t(`oggi.passi.${passo}.spiega`)}</p>}
              {voci.length === 0 && <p className="niente">{t(passo ? "oggi.nienteQui" : "oggi.niente")}</p>}
              {voci.map((voce) => (
                <div key={voce.voce} className="gruppo-voce" data-sezione={sezioneDelPasso(voce.passo)}>
                  <h3>
                    {t(`vista.voci.${voce.voce}`)} <span className="conta">{voce.numero}</span>
                  </h3>
                  <ul>
                    {righe.filter((r) => r.voce === voce).map(({ chiave, riga }) => (
                      <li key={chiave}>
                        <button type="button" aria-current={chiave === aperta?.chiave ? "true" : undefined} onClick={() => apri(chiave)}>
                          <span>
                            <strong>{riga.titolo}</strong>
                            {riga.dettaglio && <span className="nota">{riga.dettaglio}</span>}
                          </span>
                          {riga.importoCentesimi !== null && <span className="importo">{inEuro(riga.importoCentesimi)}</span>}
                        </button>
                      </li>
                    ))}
                  </ul>
                  {voce.numero > voce.prime.length && (
                    <IonButton size="small" fill="clear" routerLink={elenco(voce.voce)} aria-label={t("oggi.apriVoce", { voce: t(`vista.voci.${voce.voce}`) })}>
                      {t("oggi.apriTutte", { count: voce.numero })}
                    </IonButton>
                  )}
                </div>
              ))}
            </section>
            {aperta && <Dettaglio voce={aperta.voce} riga={aperta.riga} rif={dettaglio} />}
          </div>
        </>
      )}
    </PaginaGestione>
  );
}

// La riga scelta: a chi tocca, che cosa manca e il pulsante per farlo.
function Dettaglio({ voce, riga, rif }: { voce: VoceDelPasso; riga: Riga; rif: RefObject<HTMLElement | null> }) {
  const { t } = useTranslation();
  const dove = DOVE[voce.voce];
  const suaScheda = scheda(riga);
  return (
    <section ref={rif} tabIndex={-1} className="foglio dettaglio-oggi" aria-label={t("oggi.dettaglio")} data-sezione={sezioneDelPasso(voce.passo)}>
      <p>
        <span className="etichetta-sezione">{t(`oggi.passi.${voce.passo}.titolo`)}</span> <span className={`chi chi-${voce.chi}`}>{t(`oggi.tocca.${voce.chi}`)}</span>
      </p>
      <h2>{riga.titolo}</h2>
      <p className="nota">{[t(`vista.voci.${voce.voce}`), riga.dettaglio, riga.data && dataLeggibile(riga.data)].filter(Boolean).join(" · ")}</p>
      {riga.importoCentesimi !== null && <p className="importo-grande">{inEuro(riga.importoCentesimi)}</p>}
      <p>{t(`oggi.cosaFare.${voce.voce}`)}</p>
      {dove && <IonButton routerLink={dove}>{t("oggi.vai")}</IonButton>}
      {suaScheda && (
        <IonButton routerLink={suaScheda} fill={dove ? "outline" : "solid"}>
          {t("oggi.apriScheda")}
        </IonButton>
      )}
      {!dove && !suaScheda && <IonButton routerLink={elenco(voce.voce)}>{t("oggi.apriTutte", { count: voce.numero })}</IonButton>}
    </section>
  );
}
