// Rinnovo annuale dell'adozione (FR-ADO-04): si paga a fine anno per l'anno dopo.
// Date proposte in attesa della risposta dell'associazione (Allegato F); diventeranno impostazioni in M5 (FR-IMP-01).
const SECONDO_PROMEMORIA = "01-10";
const TERMINE = "02-01"; // dal 1° febbraio chi non ha pagato risulta "non rinnovata"

// L'anno da rinnovare oggi, "AAAA-MM-GG": a dicembre l'anno prossimo, a gennaio quello appena iniziato.
export function annoDaRinnovare(oggi: string): number | null {
  const [anno, mese] = [Number(oggi.slice(0, 4)), oggi.slice(5, 7)];
  return mese === "12" ? anno + 1 : mese === "01" ? anno : null;
}

export function promemoriaDovuto(oggi: string, inviati: number): boolean {
  if (annoDaRinnovare(oggi) === null) return false;
  return inviati === 0 || (inviati === 1 && oggi.slice(5, 7) === "01" && oggi.slice(5) >= SECONDO_PROMEMORIA);
}

// Gli anni fino a questo compreso non si aspettano più.
export function ultimoAnnoScaduto(oggi: string): number {
  return Number(oggi.slice(0, 4)) - (oggi.slice(5) >= TERMINE ? 0 : 1);
}

export function erroreDataChiusura(data: string, inizio: string, oggi: string): string | null {
  if (data > oggi) return "La data non può essere nel futuro.";
  if (data < inizio) return "La data non può venire prima dell'inizio dell'adozione.";
  return null;
}
