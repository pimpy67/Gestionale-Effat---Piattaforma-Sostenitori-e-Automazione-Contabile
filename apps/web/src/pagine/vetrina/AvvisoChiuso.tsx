import { useTranslation } from "react-i18next";
import { Avviso } from "../../componenti/Avviso";
import { api } from "../../servizi/api";
import { useLettura } from "../../servizi/useLettura";

// Prima dell'apertura le pagine d'ingresso lo dicono: entra solo chi è stato invitato (FR-REG-07).
export function useChiuso(): boolean {
  const { dati } = useLettura(() => api.GET("/api/v1/auth/apertura"), "apertura");
  return dati?.aperta === false;
}

export function AvvisoChiuso() {
  return useChiuso() ? <TestoChiuso /> : null;
}

export function TestoChiuso() {
  const { t } = useTranslation();
  return (
    <Avviso tipo="attenzione">
      <strong>{t("apertura.titolo")}</strong> {t("apertura.testo")}
    </Avviso>
  );
}
