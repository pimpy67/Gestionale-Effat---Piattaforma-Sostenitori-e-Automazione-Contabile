import { GIORNO } from "../../../comune/orologio/orologio";

// L'impegno con bonifico (SOS-05 AC-03, FR-IMP-01): promemoria dopo 7 giorni, decade dopo 30.
export const GIORNI_PROMEMORIA = 7;
export const GIORNI_DECADENZA = 30;
export const MOTIVO_ANNULLATA_DA_CHI_DONA = "Annullata da chi l'ha scelta, prima del bonifico.";
export const MOTIVO_DECADENZA = `Nessuna quietanza entro ${GIORNI_DECADENZA} giorni.`;

export const decadeIl = (creatoIl: Date) => new Date(creatoIl.getTime() + GIORNI_DECADENZA * GIORNO);

// Le date sono giorni "AAAA-MM-GG", che si confrontano come testo.
export function erroreDataBonifico(data: string, oggi: string): string | null {
  if (data > oggi) return "La data del bonifico non può essere nel futuro.";
  if (data < `${Number(oggi.slice(0, 4)) - 1}${oggi.slice(4)}`) return "Controlla la data: è di più di un anno fa.";
  return null;
}

// Quello che avanza rispetto alle voci scelte va alla Cassa sostegno Effatà; se manca lo vede l'amministratore (SOS-05 AC-05).
export function differenza(importoBonifico: number, attesi: number): { inCassa: number; mancanti: number } {
  return { inCassa: Math.max(0, importoBonifico - attesi), mancanti: Math.max(0, attesi - importoBonifico) };
}
