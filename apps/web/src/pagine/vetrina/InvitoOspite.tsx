import { useTranslation } from "react-i18next";
import { Link, useLocation } from "react-router-dom";
import { useSessione } from "../../sessione/ContestoSessione";
import { versoRegistrazione } from "../../sessione/ritorno";

// L'ospite guarda la vetrina per qualche giorno; per donare si registra (SOS-03 AC-09, FR-REG-05).
export function InvitoOspite() {
  const { t } = useTranslation();
  const { stato } = useSessione();
  const { pathname } = useLocation();
  if (stato.fase !== "autenticato" || stato.profilo.tipo !== "ospite") return null;
  const { scadeIl } = stato.profilo;
  return (
    <p className="nota">
      {scadeIl ? t("vetrina.ospiteFinoAl", { data: new Date(scadeIl).toLocaleDateString("it-IT", { dateStyle: "long" }) }) : t("vetrina.ospite")}{" "}
      <Link to={versoRegistrazione(pathname)}>{t("vetrina.registratiPerDonare")}</Link>
    </p>
  );
}
