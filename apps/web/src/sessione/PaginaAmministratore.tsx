import { useTranslation } from "react-i18next";
import type { ReactNode } from "react";
import { Avviso } from "../componenti/Avviso";
import { PaginaModulo } from "../componenti/PaginaModulo";
import { useSessione } from "./ContestoSessione";
import { PaginaProtetta } from "./PaginaProtetta";

// Pagine del solo amministratore (cap. 13.2, AMM-08 AC-06): chi ha un altro ruolo vede un avviso.
// È solo una comodità: il controllo vero lo fa l'API, che risponde 403 (NFR-07).
export function PaginaAmministratore({ children }: { children: ReactNode }) {
  return (
    <PaginaProtetta>
      <SoloAmministratore>{children}</SoloAmministratore>
    </PaginaProtetta>
  );
}

function SoloAmministratore({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const { stato } = useSessione();
  if (stato.fase === "autenticato" && stato.profilo.ruoli.includes("amministratore")) return <>{children}</>;
  return (
    <PaginaModulo titolo={t("amministrazione.titolo")}>
      <Avviso tipo="errore">{t("amministrazione.negato")}</Avviso>
    </PaginaModulo>
  );
}
