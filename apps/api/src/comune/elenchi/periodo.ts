import { GIORNO, ORA } from "../orologio/orologio";
import { ErroreValidazione } from "../errori/errore-validazione";
import { oggiInItalia } from "../../moduli/famiglie/dominio/uscita";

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

function controlla(dal?: string, al?: string): void {
  if (dal && al && dal > al) throw new ErroreValidazione([{ campo: "dal", messaggio: "La data di inizio viene dopo quella di fine." }]);
}

// Per filtrare un elenco: una delle due date, o tutte e due, possono mancare.
export function fraIstanti(dal?: string, al?: string): { gte?: Date; lt?: Date } | undefined {
  controlla(dal, al);
  return dal || al ? { gte: dal ? limiti({ dal, al: dal }).gte : undefined, lt: al ? limiti({ dal: al, al }).lt : undefined } : undefined;
}

// Lo stesso per le colonne che contengono solo il giorno, senza ora.
export function fraDate(dal?: string, al?: string): { gte?: Date; lte?: Date } | undefined {
  controlla(dal, al);
  return dal || al ? { gte: dal ? new Date(dal) : undefined, lte: al ? new Date(al) : undefined } : undefined;
}

export function limiti({ dal, al }: Periodo): { gte: Date; lt: Date } {
  return { gte: inizioGiorno(dal), lt: inizioGiorno(new Date(Date.parse(al) + GIORNO).toISOString().slice(0, 10)) };
}
