import type { AzioneVolontario } from "../../../comune/sicurezza/identita";

export const TIPI_COSA = ["prove", "scheda", "bozza"] as const;
export type TipoCosa = (typeof TIPI_COSA)[number];

const PERMESSO: Record<TipoCosa, AzioneVolontario> = { prove: "carica_prove", scheda: "aggiorna_schede", bozza: "prepara_richieste" };

// Il volontario vede solo i tipi che rientrano nei suoi permessi (VOL-03 AC-04).
export function tipiVisibili(amministratore: boolean, permessi: string[], scelto?: TipoCosa): TipoCosa[] {
  return TIPI_COSA.filter((t) => (!scelto || t === scelto) && (amministratore || permessi.includes(PERMESSO[t])));
}

// Lo stesso giorno, tanti mesi prima; se quel giorno non c'è, l'ultimo del mese.
export function mesiFa(adesso: Date, mesi: number): Date {
  const data = new Date(adesso);
  data.setUTCMonth(data.getUTCMonth() - mesi);
  if (data.getUTCDate() !== adesso.getUTCDate()) data.setUTCDate(0);
  return data;
}
