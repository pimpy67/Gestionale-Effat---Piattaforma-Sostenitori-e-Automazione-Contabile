import { GIORNO } from "../../../comune/orologio/orologio";

// L'impegno con bonifico (SOS-05 AC-03): promemoria e decadenza dopo i giorni scelti nelle impostazioni (FR-IMP-01).
export const MOTIVO_ANNULLATA_DA_CHI_DONA = "Annullata da chi l'ha scelta, prima del bonifico.";
export const motivoDecadenza = (giorni: number) => `Nessuna quietanza entro ${giorni} giorni.`;

export const decadeIl = (creatoIl: Date, giorni: number) => new Date(creatoIl.getTime() + giorni * GIORNO);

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
