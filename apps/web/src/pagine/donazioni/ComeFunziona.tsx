import { useTranslation } from "react-i18next";

// "Come funziona la tua donazione" (SOS-05 AC-07, FR-CAR-02): nella richiesta, nel carrello e prima di donare.
export function ComeFunziona({ aperto = false }: { aperto?: boolean }) {
  const { t } = useTranslation();
  return (
    <details open={aperto}>
      <summary>{t("dona.regola.titolo")}</summary>
      <ul>
        {(["conclusione", "primo", "credito", "scadenza"] as const).map((punto) => (
          <li key={punto}>{t(`dona.regola.${punto}`)}</li>
        ))}
      </ul>
    </details>
  );
}
