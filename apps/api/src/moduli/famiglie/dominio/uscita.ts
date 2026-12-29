// Uscita di un bambino dal programma (AMM-02 AC-04). Le date sono giorni "AAAA-MM-GG", che si confrontano come testo.

// Uno solo per tutti: crearlo a ogni data, nei file con migliaia di righe, occupa molta memoria.
const GIORNO_ITALIANO = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Rome" });

// Il giorno di oggi in Italia: di notte la data UTC è ancora quella di ieri.
export function oggiInItalia(adesso: Date): string {
  return GIORNO_ITALIANO.format(adesso);
}

// null se la data va bene. Lo stato cambia subito, quindi un'uscita futura non avrebbe senso.
export function erroreDataUscita(uscita: string, nascita: string, oggi: string): string | null {
  if (uscita > oggi) return "La data non può essere nel futuro.";
  if (uscita < nascita) return "La data non può venire prima della nascita.";
  return null;
}
