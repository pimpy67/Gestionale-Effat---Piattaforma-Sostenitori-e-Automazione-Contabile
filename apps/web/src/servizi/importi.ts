const EURO = new Intl.NumberFormat("it-IT", { style: "currency", currency: "EUR" });
const MASSIMO = 2_147_483_647; // il più grande intero che il database accetta

// Gli importi viaggiano in centesimi interi (PRD cap. 12): si trasformano in euro solo per mostrarli.
export function inEuro(centesimi: number): string {
  return EURO.format(centesimi / 100);
}

// Il valore da scrivere in un campo di testo: 3050 → "30,50".
export function perCampo(centesimi: number | null): string {
  return centesimi === null ? "" : (centesimi / 100).toFixed(2).replace(".", ",");
}

// Legge un importo scritto a mano: "30", "30,50", "30.50", "1.500" (migliaia) o "1.500,00".
// Campo vuoto = null (importo libero); testo non valido = undefined.
export function inCentesimi(testo: string): number | null | undefined {
  const pulito = testo.replace(/[€\s]/g, "");
  if (pulito === "") return null;
  let normale: string;
  if (/^\d{1,3}(\.\d{3})+(,\d{1,2})?$/.test(pulito)) normale = pulito.replace(/\./g, "").replace(",", ".");
  else if (/^\d+([.,]\d{1,2})?$/.test(pulito)) normale = pulito.replace(",", ".");
  else return undefined;
  const centesimi = Math.round(Number(normale) * 100);
  return centesimi <= MASSIMO ? centesimi : undefined;
}
