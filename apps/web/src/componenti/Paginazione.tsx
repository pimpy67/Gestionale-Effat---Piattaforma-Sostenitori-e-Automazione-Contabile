import { IonButton } from "@ionic/react";
import { useTranslation } from "react-i18next";

// Pagine di un elenco (NFR-14): quante righe in tutto e i pulsanti avanti e indietro.
export function Paginazione({ pagina, dimensione, totale, vai }: { pagina: number; dimensione: number; totale: number; vai: (pagina: number) => void }) {
  const { t } = useTranslation();
  const pagine = Math.max(1, Math.ceil(totale / dimensione));
  return (
    <nav className="paginazione" aria-label={t("paginazione.titolo")}>
      <IonButton fill="outline" size="small" disabled={pagina <= 1} onClick={() => vai(pagina - 1)}>
        {t("paginazione.precedente")}
      </IonButton>
      <span>{t("paginazione.posizione", { pagina, pagine })}</span>
      <IonButton fill="outline" size="small" disabled={pagina >= pagine} onClick={() => vai(pagina + 1)}>
        {t("paginazione.successiva")}
      </IonButton>
    </nav>
  );
}
