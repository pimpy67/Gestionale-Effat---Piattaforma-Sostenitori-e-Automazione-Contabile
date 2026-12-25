import { createHmac, timingSafeEqual } from "node:crypto";

// Un link alla foto vale 10 minuti (NFR-08). Il link lega foto, chi lo ha chiesto e la scadenza:
// cambiare uno di questi dati invalida la firma.
export const DURATA_LINK_MS = 10 * 60 * 1000;

export type EsitoFirma = "valida" | "scaduta" | "non_valida";

export function firma(id: string, chi: string, scadenza: number, chiave: string): string {
  return createHmac("sha256", chiave).update(`${id}\n${chi}\n${scadenza}`).digest("base64url");
}

// Prima si controlla la firma, poi la scadenza: un link manomesso non dice nulla nemmeno sulla sua scadenza.
export function verificaFirma(
  id: string,
  chi: string,
  scadenza: number,
  firmaRicevuta: string,
  chiave: string,
  adesso: number,
): EsitoFirma {
  const attesa = Buffer.from(firma(id, chi, scadenza, chiave));
  const ricevuta = Buffer.from(firmaRicevuta);
  if (attesa.length !== ricevuta.length || !timingSafeEqual(attesa, ricevuta)) return "non_valida";
  return adesso > scadenza ? "scaduta" : "valida";
}
