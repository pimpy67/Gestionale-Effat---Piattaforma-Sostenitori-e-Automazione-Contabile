import { useTranslation } from "react-i18next";
import type { ReactNode } from "react";
import { Avviso } from "../componenti/Avviso";
import { PaginaModulo } from "../componenti/PaginaModulo";
import { useSessione, type Profilo } from "./ContestoSessione";
import { PaginaProtetta } from "./PaginaProtetta";

// L'amministratore può sempre; il volontario solo con l'azione abilitata (FR-RUO-01).
export function puoGestire(profilo: Profilo, permesso?: string): boolean {
  if (profilo.ruoli.includes("amministratore")) return true;
  return permesso !== undefined && profilo.ruoli.includes("volontario") && profilo.permessi.includes(permesso);
}

// Chi può donare e ha un'area del sostenitore (cap. 13.2): amministratori e volontari donano con il loro ruolo di sostenitore, se ce l'hanno.
export function puoDonare(profilo: Profilo): boolean {
  return profilo.ruoli.some((r) => r === "simpatizzante" || r === "sostenitore");
}

// Pagine dell'amministratore (cap. 13.2, AMM-08 AC-06): chi ha un altro ruolo vede un avviso.
// Con "permesso" la pagina si apre anche al volontario che ha quell'azione abilitata.
// È solo una comodità: il controllo vero lo fa l'API, che risponde 403 (NFR-07).
// Con "volontari" si apre a ogni volontario, anche senza azioni abilitate.
export function PaginaAmministratore({ permesso, volontari, children }: { permesso?: string; volontari?: boolean; children: ReactNode }) {
  return (
    <PaginaProtetta>
      <SoloAmministratore permesso={permesso} volontari={volontari}>{children}</SoloAmministratore>
    </PaginaProtetta>
  );
}

function SoloAmministratore({ permesso, volontari, children }: { permesso?: string; volontari?: boolean; children: ReactNode }) {
  const { t } = useTranslation();
  const { stato } = useSessione();
  if (stato.fase === "autenticato" && (puoGestire(stato.profilo, permesso) || (volontari && stato.profilo.ruoli.includes("volontario")))) return <>{children}</>;
  return (
    <PaginaModulo titolo={t("amministrazione.titolo")}>
      <Avviso tipo="errore">{t(permesso ? "amministrazione.nonAbilitato" : "amministrazione.negato")}</Avviso>
    </PaginaModulo>
  );
}
