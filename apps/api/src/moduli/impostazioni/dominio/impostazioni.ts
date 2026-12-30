// Le impostazioni che l'amministratore cambia da sé (AMM-08, FR-IMP-01), con i valori predefiniti e i limiti.
// Tutti i valori viaggiano come testo: "30", "11-01" (mese-giorno), "si", "riassunto".
export const GRUPPI = ["apertura", "bonifici", "rinnovi", "crediti", "vetrina", "ospiti", "volontari", "visibilita", "avvisi"] as const;
export const TIPI = ["numero", "giorno", "si_no", "scelta", "elenco_email"] as const;

interface Definizione {
  chiave: string;
  gruppo: (typeof GRUPPI)[number];
  tipo: (typeof TIPI)[number];
  predefinito: string;
  minimo?: number;
  massimo?: number;
  scelte?: readonly string[];
}

// Dati sanitari, moduli di consenso, cognome e luogo di residenza per il sostenitore non sono qui:
// restano protetti, e una chiave che non è in elenco viene rifiutata (AMM-08 AC-02, FR-RUO-04).
export const DEFINIZIONI = [
  { chiave: "accessi.aperti", gruppo: "apertura", tipo: "si_no", predefinito: "no" }, // si parte a porta chiusa (FR-REG-07)
  { chiave: "accessi.invitati", gruppo: "apertura", tipo: "elenco_email", predefinito: "" },
  { chiave: "bonifico.promemoria", gruppo: "bonifici", tipo: "numero", predefinito: "7", minimo: 1, massimo: 90 },
  { chiave: "bonifico.decadenza", gruppo: "bonifici", tipo: "numero", predefinito: "30", minimo: 3, massimo: 180 },
  { chiave: "rinnovo.primo_promemoria", gruppo: "rinnovi", tipo: "giorno", predefinito: "11-01" },
  { chiave: "rinnovo.secondo_promemoria", gruppo: "rinnovi", tipo: "giorno", predefinito: "12-01" },
  { chiave: "rinnovo.entro", gruppo: "rinnovi", tipo: "giorno", predefinito: "12-10" },
  { chiave: "rinnovo.termine", gruppo: "rinnovi", tipo: "giorno", predefinito: "02-01" },
  { chiave: "credito.mesi", gruppo: "crediti", tipo: "numero", predefinito: "1", minimo: 1, massimo: 12 },
  { chiave: "vetrina.giorni_sostenute", gruppo: "vetrina", tipo: "numero", predefinito: "30", minimo: 0, massimo: 365 },
  { chiave: "vetrina.giorni_senza_sostenitori", gruppo: "vetrina", tipo: "numero", predefinito: "30", minimo: 1, massimo: 365 },
  { chiave: "ospite.durata", gruppo: "ospiti", tipo: "numero", predefinito: "7", minimo: 2, massimo: 90 },
  { chiave: "ospite.promemoria", gruppo: "ospiti", tipo: "numero", predefinito: "5", minimo: 1, massimo: 89 },
  { chiave: "volontari.mesi_senza_aggiornamenti", gruppo: "volontari", tipo: "numero", predefinito: "6", minimo: 1, massimo: 24 },
  { chiave: "volontari.giorni_presa_in_carico", gruppo: "volontari", tipo: "numero", predefinito: "30", minimo: 1, massimo: 180 },
  { chiave: "volontario.cognome", gruppo: "visibilita", tipo: "si_no", predefinito: "no" },
  { chiave: "sostenitore.scuola", gruppo: "visibilita", tipo: "si_no", predefinito: "si" },
  { chiave: "sostenitore.storia", gruppo: "visibilita", tipo: "scelta", predefinito: "riassunto", scelte: ["no", "riassunto", "completa"] },
  { chiave: "avvisi.bozze", gruppo: "avvisi", tipo: "si_no", predefinito: "si" },
] as const satisfies readonly Definizione[];
export type Chiave = (typeof DEFINIZIONI)[number]["chiave"];

export const definizione = (chiave: string): Definizione | undefined => DEFINIZIONI.find((d) => d.chiave === chiave);

// Le date del rinnovo delle adozioni, "MM-GG" (FR-ADO-04).
export interface DateRinnovo {
  primo: string; // da qui si può pagare l'anno dopo e parte il primo promemoria
  secondo: string;
  entro: string; // il giorno consigliato per pagare
  termine: string; // dell'anno dopo: da qui l'anno non pagato è "non rinnovato"
}

export function componiImpostazioni(scelte: ReadonlyMap<string, string>) {
  // Un valore salvato che non va più bene non ferma il gestionale: si usa quello predefinito.
  const testo = (chiave: Chiave): string => {
    const scelto = scelte.get(chiave);
    return scelto !== undefined && erroreValore(chiave, scelto) === null ? scelto : definizione(chiave)!.predefinito;
  };
  const numero = (chiave: Chiave) => Number(testo(chiave));
  return {
    accessiAperti: testo("accessi.aperti") === "si",
    invitati: elencoEmail(testo("accessi.invitati")),
    bonificoPromemoria: numero("bonifico.promemoria"),
    bonificoDecadenza: numero("bonifico.decadenza"),
    rinnovo: { primo: testo("rinnovo.primo_promemoria"), secondo: testo("rinnovo.secondo_promemoria"), entro: testo("rinnovo.entro"), termine: testo("rinnovo.termine") } satisfies DateRinnovo as DateRinnovo,
    creditoMesi: numero("credito.mesi"),
    giorniSostenute: numero("vetrina.giorni_sostenute"),
    giorniSenzaSostenitori: numero("vetrina.giorni_senza_sostenitori"),
    ospiteDurata: numero("ospite.durata"),
    ospitePromemoria: numero("ospite.promemoria"),
    mesiSenzaAggiornamenti: numero("volontari.mesi_senza_aggiornamenti"),
    giorniPresaInCarico: numero("volontari.giorni_presa_in_carico"),
    cognomeAlVolontario: testo("volontario.cognome") === "si",
    scuolaAlSostenitore: testo("sostenitore.scuola") === "si",
    storiaAlSostenitore: testo("sostenitore.storia") as "no" | "riassunto" | "completa",
    emailBozze: testo("avvisi.bozze") === "si",
  };
}
export type Impostazioni = ReturnType<typeof componiImpostazioni>;
export const PREDEFINITE: Impostazioni = componiImpostazioni(new Map());

const MASSIMO_INVITATI = 50;
// Una email per riga; vanno bene anche virgole, punti e virgola e spazi.
function elencoEmail(valore: string): string[] {
  return [...new Set(valore.toLowerCase().split(/[\s,;]+/).filter(Boolean))];
}

// Il 29 febbraio non c'è tutti gli anni: non si può scegliere.
const giornoValido = (valore: string) => /^\d{2}-\d{2}$/.test(valore) && new Date(`2027-${valore}T00:00:00Z`).toJSON()?.slice(5, 10) === valore;

export function erroreValore(chiave: string, valore: string): string | null {
  const d = definizione(chiave);
  if (!d) return "Questa impostazione non esiste o non si può cambiare.";
  if (d.tipo === "numero") {
    const n = Number(valore);
    return /^\d{1,4}$/.test(valore) && n >= d.minimo! && n <= d.massimo! ? null : `Scrivi un numero intero da ${d.minimo} a ${d.massimo}.`;
  }
  if (d.tipo === "giorno") return giornoValido(valore) ? null : "Scrivi un giorno e un mese, per esempio 01/11.";
  if (d.tipo === "elenco_email") {
    const email = elencoEmail(valore);
    const errata = email.find((e) => !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e));
    if (errata) return `Questa email non è scritta bene: ${errata.slice(0, 100)}`;
    return email.length <= MASSIMO_INVITATI ? null : `Puoi invitare al massimo ${MASSIMO_INVITATI} persone.`;
  }
  return (d.tipo === "si_no" ? ["si", "no"] : d.scelte!).includes(valore) ? null : "Scegli una delle opzioni.";
}

// Le regole fra un valore e l'altro: si controllano sul risultato finale, non sui soli campi cambiati.
export function erroriInsieme(i: Impostazioni): { campo: Chiave; messaggio: string }[] {
  const { primo, secondo, entro, termine } = i.rinnovo;
  const regole: [boolean, Chiave, string][] = [
    [i.bonificoPromemoria < i.bonificoDecadenza, "bonifico.promemoria", "Il promemoria deve arrivare prima dell'annullamento."],
    [i.ospitePromemoria < i.ospiteDurata, "ospite.promemoria", "Il promemoria deve arrivare prima della fine dell'accesso."],
    [primo >= "07-01", "rinnovo.primo_promemoria", "Scegli un giorno da luglio in poi."],
    [secondo > primo, "rinnovo.secondo_promemoria", "Il secondo promemoria viene dopo il primo."],
    [entro >= secondo, "rinnovo.entro", "Il giorno consigliato non può venire prima del secondo promemoria."],
    [termine >= "01-02" && termine <= "06-30", "rinnovo.termine", "Scegli un giorno fra il 2 gennaio e il 30 giugno."],
  ];
  return regole.filter(([giusto]) => !giusto).map(([, campo, messaggio]) => ({ campo, messaggio }));
}

const MESI = ["gennaio", "febbraio", "marzo", "aprile", "maggio", "giugno", "luglio", "agosto", "settembre", "ottobre", "novembre", "dicembre"];
// "11-01" → "1° novembre"
export function giornoMese(valore: string): string {
  const [mese, giorno] = valore.split("-").map(Number);
  return `${giorno === 1 ? "1°" : giorno} ${MESI[mese! - 1]}`;
}

// La storia breve per il sostenitore: le prime frasi, senza tagliare a metà una parola.
export function riassunto(storia: string, massimo = 300): string {
  const testo = storia.trim();
  if (testo.length <= massimo) return testo;
  const inizio = testo.slice(0, massimo);
  const frase = Math.max(...[". ", "! ", "? ", ".\n"].map((fine) => inizio.lastIndexOf(fine)));
  if (frase > massimo / 3) return inizio.slice(0, frase + 1);
  return `${inizio.slice(0, Math.max(inizio.lastIndexOf(" "), 1)).trimEnd()}…`;
}
