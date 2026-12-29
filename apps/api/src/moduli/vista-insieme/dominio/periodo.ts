import { GIORNO, ORA } from "../../../comune/orologio/orologio";
import { oggiInItalia } from "../../famiglie/dominio/uscita";

export interface Periodo {
  dal: string; // "AAAA-MM-GG", compresi tutti e due i giorni
  al: string;
}

export const eGiorno = (testo: string): boolean => /^\d{4}-\d{2}-\d{2}$/.test(testo) && !Number.isNaN(Date.parse(testo)) && new Date(testo).toISOString().startsWith(testo);

// Senza scelta si guarda l'anno in corso, dal 1° gennaio a oggi. Un testo è il motivo per cui il periodo non va bene.
export function leggiPeriodo(dal: string | undefined, al: string | undefined, adesso: Date): Periodo | string {
  const fine = al ?? oggiInItalia(adesso);
  const inizio = dal ?? `${fine.slice(0, 4)}-01-01`;
  return inizio > fine ? "La data di inizio viene dopo quella di fine." : { dal: inizio, al: fine };
}

// La mezzanotte italiana, che in UTC è un'ora prima d'inverno e due d'estate.
export function inizioGiorno(giorno: string): Date {
  const utc = Date.parse(giorno);
  const estate = new Date(utc - 2 * ORA);
  return oggiInItalia(estate) === giorno ? estate : new Date(utc - ORA);
}

// L'estratto conto da importare: quello del mese scorso, entro il giorno 10 (AMM-05 AC-09).
export function estrattoAtteso(oggi: string): { mese: string; ultimoGiorno: string; entro: string } {
  const ultimoGiorno = new Date(Date.UTC(Number(oggi.slice(0, 4)), Number(oggi.slice(5, 7)) - 1, 0)).toISOString().slice(0, 10);
  return { mese: ultimoGiorno.slice(0, 7), ultimoGiorno, entro: `${oggi.slice(0, 7)}-10` };
}

export function limiti({ dal, al }: Periodo): { gte: Date; lt: Date } {
  return { gte: inizioGiorno(dal), lt: inizioGiorno(new Date(Date.parse(al) + GIORNO).toISOString().slice(0, 10)) };
}
