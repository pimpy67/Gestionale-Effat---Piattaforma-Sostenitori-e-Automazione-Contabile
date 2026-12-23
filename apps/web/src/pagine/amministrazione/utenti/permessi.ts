import type { Schemi } from "../../../servizi/api";

export type Utente = Schemi["UtenteRisposta"];
type Modifica = Schemi["ModificaUtenteDto"];
export type RuoloAssegnabile = NonNullable<Modifica["ruoli"]>[number];
export type Azione = NonNullable<Modifica["permessi"]>[number];

// Ruoli che l'amministratore assegna a mano; simpatizzante e sostenitore nascono da soli (FR-REG-04).
export const RUOLI_ASSEGNABILI: readonly RuoloAssegnabile[] = ["volontario", "amministratore", "socio"];
// Azioni abilitabili a un volontario (FR-RUO-01). I dati sensibili non ci sono: non si possono concedere (FR-RUO-02).
export const AZIONI: readonly Azione[] = ["prepara_richieste", "carica_prove", "aggiorna_schede", "pubblica_social"];

export interface Scelte {
  ruoli: RuoloAssegnabile[];
  permessi: Azione[];
}

export function scelteDi(utente: Utente): Scelte {
  return {
    ruoli: RUOLI_ASSEGNABILI.filter((r) => utente.ruoli.includes(r)),
    permessi: AZIONI.filter((a) => utente.permessi.includes(a)),
  };
}

export function alterna<T>(elenco: readonly T[], voce: T, presente: boolean): T[] {
  const senza = elenco.filter((v) => v !== voce);
  return presente ? [...senza, voce] : senza;
}

// Le azioni valgono solo per un volontario: senza quel ruolo l'API rifiuterebbe la richiesta.
export function daInviare({ ruoli, permessi }: Scelte): Scelte {
  return { ruoli, permessi: ruoli.includes("volontario") ? permessi : [] };
}

export function sonoUguali(a: Scelte, b: Scelte): boolean {
  const chiave = (s: Scelte) => JSON.stringify([[...s.ruoli].sort(), [...s.permessi].sort()]);
  return chiave(daInviare(a)) === chiave(daInviare(b));
}

export type Conferma = "nominaAmministratore" | "togliAmministratore" | "togliAmministratoreASe";

// Dare o togliere il ruolo di amministratore apre o chiude i dati sensibili: si chiede sempre conferma.
export function confermaNecessaria(prima: Scelte, dopo: Scelte, seStesso: boolean): Conferma | null {
  const era = prima.ruoli.includes("amministratore");
  const sara = dopo.ruoli.includes("amministratore");
  if (!era && sara) return "nominaAmministratore";
  if (era && !sara) return seStesso ? "togliAmministratoreASe" : "togliAmministratore";
  return null;
}
