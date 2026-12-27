import { IonButton } from "@ionic/react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Avviso } from "../../componenti/Avviso";
import { Caricamento } from "../../componenti/Caricamento";
import { PaginaGestione } from "../../componenti/PaginaGestione";
import { api } from "../../servizi/api";
import { dataLeggibile } from "../../servizi/date";
import { inEuro } from "../../servizi/importi";
import { useInvio } from "../../servizi/useInvio";
import { useLettura } from "../../servizi/useLettura";
import { titoloRichiesta } from "../vetrina/testi";
import { ComeFunziona } from "./ComeFunziona";

// Il credito solidale (SOS-06): importo, scadenza e richieste compatibili da sostenere con un clic.
export default function Crediti() {
  const { t } = useTranslation();
  const { dati, errore, ricarica } = useLettura(() => api.GET("/api/v1/me/crediti"), "crediti");
  const invio = useInvio();
  const [fatto, setFatto] = useState(false);

  async function usa(id: string, richiesta: string) {
    setFatto(false);
    const esito = await invio.invia(() => api.POST("/api/v1/me/crediti/{id}/utilizzo", { params: { path: { id } }, body: { richiesta } }));
    setFatto(esito.ok);
    await ricarica(); // anche dopo un errore: la richiesta può essere appena stata sostenuta
  }

  return (
    <PaginaGestione titolo={t("crediti.titolo")} indietro="/area-riservata">
      <h1>{t("crediti.titolo")}</h1>
      <ComeFunziona />
      {fatto && <Avviso tipo="successo">{t("crediti.usato")}</Avviso>}
      {(invio.errore ?? errore) && <Avviso tipo="errore">{invio.errore ?? errore}</Avviso>}
      {!dati && !errore && <Caricamento testo={t("comune.caricamento")} />}
      {dati?.length === 0 && <p>{t("crediti.nessuno")}</p>}
      {dati?.map((c) => (
        <section key={c.id} aria-label={t("crediti.di", { importo: inEuro(c.importoCentesimi) })}>
          <h2>{t("crediti.di", { importo: inEuro(c.importoCentesimi) })}</h2>
          <p>
            {c.categoria} · {c.usatoPer ? t("crediti.usatoPer", { codice: c.usatoPer }) : t(c.stato === "scaduto" ? "crediti.scaduto" : "crediti.entro", { data: dataLeggibile(c.scadeIl) })}
          </p>
          {c.stato === "attivo" && c.compatibili.length === 0 && <p>{t("crediti.nessunaCompatibile")}</p>}
          {c.compatibili.length > 0 && (
            <ul className="righe-carrello" aria-label={t("crediti.compatibili")}>
              {c.compatibili.map((r) => (
                <li key={r.codice}>
                  <div>
                    {titoloRichiesta(t, r)} <span className="nota">{r.codice}</span>
                  </div>
                  <IonButton size="small" disabled={invio.inCorso} aria-label={t("crediti.usaPer", { nome: titoloRichiesta(t, r) })} onClick={() => void usa(c.id, r.codice)}>
                    {t("crediti.usa")}
                  </IonButton>
                </li>
              ))}
            </ul>
          )}
        </section>
      ))}
    </PaginaGestione>
  );
}
