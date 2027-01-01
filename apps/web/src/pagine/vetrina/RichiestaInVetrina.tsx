import { IonButton, useIonViewWillEnter } from "@ionic/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useParams } from "react-router-dom";
import { Avviso } from "../../componenti/Avviso";
import { Caricamento } from "../../componenti/Caricamento";
import { PaginaGestione } from "../../componenti/PaginaGestione";
import { api } from "../../servizi/api";
import { inEuro } from "../../servizi/importi";
import { useInvio } from "../../servizi/useInvio";
import { useLettura } from "../../servizi/useLettura";
import { useLinkFoto } from "../../servizi/useLinkFoto";
import { ComeFunziona } from "../donazioni/ComeFunziona";
import { AzioniRichiesta } from "./AzioniRichiesta";
import { FotoVetrina } from "./FotoVetrina";
import { InvitoOspite } from "./InvitoOspite";
import { perChi, titoloRichiesta, type RichiestaVetrina } from "./testi";

// Una richiesta della vetrina, con tutte le foto e la storia. È anche la pagina che si condivide (SOS-03 AC-07).
export default function RichiestaInVetrina() {
  const { t } = useTranslation();
  const { codice = "" } = useParams();
  const [richiesta, setRichiesta] = useState<RichiestaVetrina | null>(null);
  const { invia: leggi, errore } = useInvio();
  const link = useLinkFoto(richiesta?.fotoIds ?? []);
  const categorie = useLettura(() => api.GET("/api/v1/categorie"), "categorie");
  const annuale = categorie.dati?.some((c) => c.adozione && c.id === richiesta?.categoria.id); // l'adozione è un impegno annuale (FR-ADO-04)

  const carica = useCallback(async () => {
    const esito = await leggi(() => api.GET("/api/v1/richieste/vetrina/{codice}", { params: { path: { codice } } }));
    setRichiesta(esito.ok && esito.data ? esito.data : null);
  }, [leggi, codice]);

  useEffect(() => {
    void carica();
  }, [carica]);

  const giaVista = useRef(false);
  useIonViewWillEnter(() => {
    if (giaVista.current) void carica();
    giaVista.current = true;
  }, [carica]);

  // Nel messaggio niente nome del bambino: lo legge solo chi entra nella vetrina.
  const messaggio = t("vetrina.messaggio", { indirizzo: `${window.location.origin}/vetrina/${codice}` });

  return (
    <PaginaGestione titolo={t("vetrina.richiesta")} indietro="/vetrina">
      {errore && <Avviso tipo="errore">{errore}</Avviso>}
      {!richiesta && !errore && <Caricamento testo={t("comune.caricamento")} />}
      {richiesta && (
        <article className="scheda-richiesta">
          <div>
            {richiesta.fotoIds.length > 0 ? (
              <ul className="foto-richiesta" aria-label={t("vetrina.foto")}>
                {richiesta.fotoIds.map((id, i) => (
                  <li key={id}>
                    <FotoVetrina url={link[id]} descrizione={t("vetrina.numeroFoto", { numero: i + 1 })} />
                  </li>
                ))}
              </ul>
            ) : (
              <FotoVetrina url={undefined} descrizione="" senzaFoto />
            )}
          </div>
          <div className="scheda-testo">
            <p className="tipo-aiuto">{richiesta.categoria.nome}</p>
            <h1>{titoloRichiesta(t, richiesta)}</h1>
            <p className="nota">
              {perChi(t, richiesta)} · {richiesta.codice}
            </p>
            <p className="costo">
              <strong className={richiesta.sostenuta ? "sostenuto" : undefined}>{richiesta.sostenuta ? t("vetrina.sostenuto") : inEuro(richiesta.costoCentesimi)}</strong>
              {annuale && !richiesta.sostenuta && ` ${t("vetrina.allAnno")}`}
            </p>
            {richiesta.storia && <p style={{ whiteSpace: "pre-line" }}>{richiesta.storia}</p>}
            <AzioniRichiesta codice={richiesta.codice} sostenuta={richiesta.sostenuta} />
            {!richiesta.sostenuta && <ComeFunziona />}
            <InvitoOspite />
            <IonButton href={`https://wa.me/?text=${encodeURIComponent(messaggio)}`} target="_blank" rel="noopener noreferrer" fill="outline">
              {t("vetrina.condividi")}
            </IonButton>
          </div>
        </article>
      )}
      <p>
        {richiesta?.sostenuta ? <Link to={`/vetrina?categoria=${richiesta.categoria.id}`}>{t("vetrina.simili")}</Link> : <Link to="/vetrina">{t("vetrina.altre")}</Link>}
      </p>
    </PaginaGestione>
  );
}
