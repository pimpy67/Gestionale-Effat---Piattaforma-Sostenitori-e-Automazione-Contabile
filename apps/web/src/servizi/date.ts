// Una data dell'API ("2027-01-10" o con l'ora) come si legge in italiano.
export function dataLeggibile(data: string): string {
  return new Date(data).toLocaleDateString("it-IT", { dateStyle: "long", timeZone: "Europe/Rome" });
}

// Il giorno di oggi, "AAAA-MM-GG", per i campi data.
export const oggi = () => new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Rome" }).format(new Date());

// Il compleanno arriva senza anno, "MM-GG" (FR-ADO-05).
export function giornoEMese(meseGiorno: string): string {
  return new Date(`2000-${meseGiorno}T12:00:00Z`).toLocaleDateString("it-IT", { day: "numeric", month: "long", timeZone: "UTC" });
}
