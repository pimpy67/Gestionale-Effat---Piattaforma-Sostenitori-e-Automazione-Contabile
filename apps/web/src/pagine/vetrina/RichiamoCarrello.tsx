import { IonButton } from "@ionic/react";
import { useTranslation } from "react-i18next";
import { useSelezione } from "./useSelezione";

// Chi si è registrato per donare arriva nell'area riservata: qui ritrova subito quello che aveva scelto (SOS-01 AC-08).
export function RichiamoCarrello() {
  const { t } = useTranslation();
  const { selezione } = useSelezione();
  const quante = selezione?.carrello.voci.filter((v) => v.disponibile).length ?? 0;
  if (quante === 0) return null;
  return (
    <section className="richiamo-carrello" aria-label={t("carrello.titolo")}>
      <p>{t("carrello.tiAspetta", { count: quante })}</p>
      <IonButton routerLink="/carrello" color="secondary">
        {t("carrello.vai")}
      </IonButton>
    </section>
  );
}
