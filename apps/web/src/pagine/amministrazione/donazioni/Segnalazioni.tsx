import { IonButton } from "@ionic/react";
import { useTranslation } from "react-i18next";
import { Avviso } from "../../../componenti/Avviso";
import { api } from "../../../servizi/api";
import { dataLeggibile } from "../../../servizi/date";
import { useInvio } from "../../../servizi/useInvio";
import { useLettura } from "../../../servizi/useLettura";

// Quello che l'amministratore deve controllare; in M5 entrerà nella vista d'insieme (FR-DASH-01).
export function Segnalazioni() {
  const { t } = useTranslation();
  const { dati, errore, ricarica } = useLettura(() => api.GET("/api/v1/segnalazioni", { params: { query: { pageSize: 50 } } }), "aperte");
  const azione = useInvio();

  async function chiudi(id: string) {
    await azione.invia(() => api.POST("/api/v1/segnalazioni/{id}/chiusura", { params: { path: { id } } }));
    await ricarica();
  }

  const problema = azione.errore ?? errore;
  return (
    <section aria-label={t("segnalazioni.titolo")}>
      <h2>{t("segnalazioni.titolo")}</h2>
      {problema && <Avviso tipo="errore">{problema}</Avviso>}
      {dati?.totalItems === 0 && <p className="nota">{t("segnalazioni.nessuna")}</p>}
      {dati && dati.items.length > 0 && (
        <ul className="righe-carrello" aria-label={t("segnalazioni.titolo")}>
          {dati.items.map((s) => (
            <li key={s.id}>
              <div>
                <strong>{t(`segnalazioni.tipi.${s.tipo}`, { defaultValue: s.tipo })}</strong>
                <br />
                {s.descrizione}
                <br />
                <span className="nota">{[s.persona, s.email, dataLeggibile(s.creataIl)].filter(Boolean).join(" · ")}</span>
              </div>
              <IonButton size="small" fill="outline" disabled={azione.inCorso} onClick={() => void chiudi(s.id)}>
                {t("segnalazioni.risolta")}
              </IonButton>
            </li>
          ))}
        </ul>
      )}
      {dati && dati.totalItems > dati.items.length && <p className="nota">{t("segnalazioni.altre", { count: dati.totalItems - dati.items.length })}</p>}
    </section>
  );
}
