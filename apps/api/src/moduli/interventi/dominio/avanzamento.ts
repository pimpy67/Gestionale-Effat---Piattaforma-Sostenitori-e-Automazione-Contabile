import type { StatoIntervento } from "@prisma/client";

// La prova richiesta quando la categoria non ha una checklist: senza, l'intervento non si potrebbe mai chiudere.
export const PROVA_PREDEFINITA = "Foto della consegna";

// Lo stato dopo che una prova è arrivata o è stata tolta (FR-INT-03): "rendicontato" solo con tutte le prove.
export function statoDopoLeProve(stato: StatoIntervento, completate: boolean[]): StatoIntervento {
  if (completate.length > 0 && completate.every(Boolean)) return "rendicontato";
  if (stato === "rendicontato") return "in_corso"; // una prova è stata nascosta o eliminata
  return stato === "pagato" && completate.some(Boolean) ? "in_corso" : stato;
}
