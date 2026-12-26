// Uscita di un bambino dal programma (AMM-02 AC-04). Le date sono giorni "AAAA-MM-GG", che si confrontano come testo.

// Il giorno di oggi in Italia: di notte la data UTC è ancora quella di ieri.
export function oggiInItalia(adesso: Date): string {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Rome" }).format(adesso);
}

// null se la data va bene. Lo stato cambia subito, quindi un'uscita futura non avrebbe senso.
export function erroreDataUscita(uscita: string, nascita: string, oggi: string): string | null {
  if (uscita > oggi) return "La data non può essere nel futuro.";
  if (uscita < nascita) return "La data non può venire prima della nascita.";
  return null;
}
