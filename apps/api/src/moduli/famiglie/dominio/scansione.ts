import { randomUUID } from "node:crypto";

// Scansione del modulo firmato (FR-CON-01, PRD cap. 13.5): PDF, JPG o PNG, fino a 10 MB.
export const DIMENSIONE_MASSIMA_SCANSIONE = 10 * 1024 * 1024;

export interface TipoScansione {
  estensione: "pdf" | "jpg" | "png";
  mime: "application/pdf" | "image/jpeg" | "image/png";
}

const PDF: TipoScansione = { estensione: "pdf", mime: "application/pdf" };
const JPG: TipoScansione = { estensione: "jpg", mime: "image/jpeg" };
const PNG: TipoScansione = { estensione: "png", mime: "image/png" };

// Il tipo si riconosce dai primi byte del file, non dal nome o dall'estensione che manda il browser.
export function riconosciTipoScansione(contenuto: Buffer): TipoScansione | null {
  if (contenuto.subarray(0, 5).toString("latin1") === "%PDF-") return PDF;
  if (contenuto.length >= 3 && contenuto[0] === 0xff && contenuto[1] === 0xd8 && contenuto[2] === 0xff) return JPG;
  if (contenuto.length >= 8 && contenuto.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return PNG;
  return null;
}

// Il nome nel disco è casuale: il nome originale può contenere il cognome della famiglia.
export function percorsoArchiviato(tipo: TipoScansione): string {
  return `moduli/${randomUUID()}.${tipo.estensione}`;
}

// Il tipo si ricava dal percorso salvato nel database, che ha sempre l'estensione giusta.
export function tipoDaPercorso(percorso: string): TipoScansione | null {
  if (percorso.endsWith(".pdf")) return PDF;
  if (percorso.endsWith(".jpg")) return JPG;
  if (percorso.endsWith(".png")) return PNG;
  return null;
}
