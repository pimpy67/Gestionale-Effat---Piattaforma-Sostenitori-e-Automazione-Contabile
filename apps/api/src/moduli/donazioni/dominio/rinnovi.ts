import { type DateRinnovo, giornoMese } from "../../impostazioni/dominio/impostazioni";

// Rinnovo annuale dell'adozione (FR-ADO-04): si paga a fine anno per l'anno dopo.
// Le date si cambiano dalle impostazioni (FR-IMP-01); i commenti dicono quelle predefinite.

// Chi adotta a novembre o dicembre paga già l'anno dopo: così il rinnovo non arriva subito.
export function annoDelPrimoPagamento(giorno: string, { primo }: DateRinnovo): number {
  return Number(giorno.slice(0, 4)) + (giorno.slice(5) >= primo ? 1 : 0);
}

// L'anno da rinnovare oggi, "AAAA-MM-GG": da novembre l'anno prossimo, a gennaio quello appena iniziato.
export function annoDaRinnovare(oggi: string, { primo, termine }: DateRinnovo): number | null {
  const [anno, giorno] = [Number(oggi.slice(0, 4)), oggi.slice(5)];
  return giorno >= primo ? anno + 1 : giorno < termine ? anno : null;
}

// Quale promemoria mandare oggi: il primo da novembre, il secondo da dicembre. null se non ne serve uno.
// Chi a dicembre non ha ancora avuto il primo riceve solo il secondo, non due email in due giorni.
export function promemoriaDovuto(oggi: string, giaArrivatoAl: number, date: DateRinnovo): 1 | 2 | null {
  if (annoDaRinnovare(oggi, date) === null) return null;
  const quale = oggi.slice(5) >= date.primo && oggi.slice(5) < date.secondo ? 1 : 2;
  return giaArrivatoAl < quale ? quale : null;
}

export function entroQuando(oggi: string, { primo, entro }: DateRinnovo): string | null {
  return oggi.slice(5) >= primo && oggi.slice(5) <= entro ? giornoMese(entro) : null;
}

// Il giorno da cui l'anno non pagato risulta "non rinnovata".
export const termineRinnovo = (anno: number, { termine }: DateRinnovo) => new Date(`${anno}-${termine}`);

// Gli anni fino a questo compreso non si aspettano più.
export function ultimoAnnoScaduto(oggi: string, { termine }: DateRinnovo): number {
  return Number(oggi.slice(0, 4)) - (oggi.slice(5) >= termine ? 0 : 1);
}

export function erroreDataChiusura(data: string, inizio: string, oggi: string): string | null {
  if (data > oggi) return "La data non può essere nel futuro.";
  if (data < inizio) return "La data non può venire prima dell'inizio dell'adozione.";
  return null;
}
