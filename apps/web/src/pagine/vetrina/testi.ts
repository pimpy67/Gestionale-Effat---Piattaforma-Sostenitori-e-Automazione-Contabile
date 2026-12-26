import type { TFunction } from "i18next";
import type { Schemi } from "../../servizi/api";

export type RichiestaVetrina = Schemi["RichiestaVetrinaRisposta"];

// Senza il consenso alla pubblicazione il titolo non c'è: resta "Un aiuto per Grace" (SOS-03 AC-04).
export function titoloRichiesta(t: TFunction, r: Pick<RichiestaVetrina, "titolo" | "nome">): string {
  return r.titolo ?? (r.nome ? t("vetrina.aiutoPer", { nome: r.nome }) : t("vetrina.aiutoFamiglia"));
}

// "Grace, 7 anni", oppure "Una famiglia".
export function perChi(t: TFunction, r: RichiestaVetrina): string {
  return r.nome === null ? t("vetrina.famiglia") : `${r.nome}, ${t("vetrina.anni", { count: r.eta ?? 0 })}`;
}
