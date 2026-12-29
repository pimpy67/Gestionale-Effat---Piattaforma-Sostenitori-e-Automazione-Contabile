// Rinnovo annuale dell'adozione (FR-ADO-04): si paga a fine anno per l'anno dopo.
// Le date diventeranno impostazioni in M5 (FR-IMP-01).
const ENTRO = "12-10"; // il giorno consigliato per pagare
const TERMINE = "02-01"; // dal 1° febbraio chi non ha pagato risulta "non rinnovata"

// Chi adotta a novembre o dicembre paga già l'anno dopo: così il rinnovo non arriva subito.
export function annoDelPrimoPagamento(giorno: string): number {
  return Number(giorno.slice(0, 4)) + (giorno.slice(5, 7) >= "11" ? 1 : 0);
}

// L'anno da rinnovare oggi, "AAAA-MM-GG": da novembre l'anno prossimo, a gennaio quello appena iniziato.
export function annoDaRinnovare(oggi: string): number | null {
  const [anno, mese] = [Number(oggi.slice(0, 4)), oggi.slice(5, 7)];
  return mese! >= "11" ? anno! + 1 : mese === "01" ? anno : null;
}

// Quale promemoria mandare oggi: il primo da novembre, il secondo da dicembre. null se non ne serve uno.
// Chi a dicembre non ha ancora avuto il primo riceve solo il secondo, non due email in due giorni.
export function promemoriaDovuto(oggi: string, giaArrivatoAl: number): 1 | 2 | null {
  if (annoDaRinnovare(oggi) === null) return null;
  const quale = oggi.slice(5, 7) === "11" ? 1 : 2;
  return giaArrivatoAl < quale ? quale : null;
}

export function entroQuando(oggi: string): string | null {
  return oggi.slice(5, 7) >= "11" && oggi.slice(5) <= ENTRO ? "10 dicembre" : null;
}

// Il giorno da cui l'anno non pagato risulta "non rinnovata".
export const termineRinnovo = (anno: number) => new Date(`${anno}-${TERMINE}`);

// Gli anni fino a questo compreso non si aspettano più.
export function ultimoAnnoScaduto(oggi: string): number {
  return Number(oggi.slice(0, 4)) - (oggi.slice(5) >= TERMINE ? 0 : 1);
}

export function erroreDataChiusura(data: string, inizio: string, oggi: string): string | null {
  if (data > oggi) return "La data non può essere nel futuro.";
  if (data < inizio) return "La data non può venire prima dell'inizio dell'adozione.";
  return null;
}
