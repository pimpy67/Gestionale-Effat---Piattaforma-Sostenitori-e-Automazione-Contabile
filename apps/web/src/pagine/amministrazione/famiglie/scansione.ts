// Scansione del modulo firmato (PRD cap. 13.5): PDF, JPG o PNG, fino a 10 MB.
// È un controllo di comodo prima dell'invio: quello vero lo fa il server, sui byte del file.
export const LIMITE_SCANSIONE_BYTE = 10 * 1024 * 1024;
const TIPI_AMMESSI = ["application/pdf", "image/jpeg", "image/png"];

export type ErroreScansione = "scansioneMancante" | "scansioneTipo" | "scansioneGrande";

export function erroreScansione(file: File | undefined): ErroreScansione | null {
  if (!file) return "scansioneMancante";
  if (!TIPI_AMMESSI.includes(file.type)) return "scansioneTipo";
  if (file.size > LIMITE_SCANSIONE_BYTE) return "scansioneGrande";
  return null;
}
