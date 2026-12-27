import { GIORNO } from "../../../comune/orologio/orologio";

// Credito solidale (FR-CAR-02, FR-CAR-03): vale un mese, con un'email ogni settimana e un avviso prima della scadenza.
export const GIORNI_AVVISO_SCADENZA = 3;

// Un mese di calendario: dal 31 gennaio si arriva all'ultimo giorno di febbraio, non a marzo.
export function scadenzaCredito(da: Date): Date {
  const fine = new Date(da);
  fine.setUTCMonth(fine.getUTCMonth() + 1);
  if (fine.getUTCDate() !== da.getUTCDate()) fine.setUTCDate(0);
  return fine;
}

export type AvvisoCredito = "scadenza" | "settimanale" | null;

// Quale email mandare oggi. L'avviso di scadenza ha la precedenza e si manda una volta sola.
export function avvisoCredito(credito: { creatoIl: Date; scadeIl: Date; ultimoAvvisoIl: Date | null }, adesso: Date): AvvisoCredito {
  const inizioScadenza = new Date(credito.scadeIl.getTime() - GIORNI_AVVISO_SCADENZA * GIORNO);
  if (adesso >= inizioScadenza) return !credito.ultimoAvvisoIl || credito.ultimoAvvisoIl < inizioScadenza ? "scadenza" : null;
  const ultimo = credito.ultimoAvvisoIl ?? credito.creatoIl;
  return adesso.getTime() - ultimo.getTime() >= 7 * GIORNO ? "settimanale" : null;
}
