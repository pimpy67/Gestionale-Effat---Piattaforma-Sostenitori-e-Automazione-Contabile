// Codice fiscale di una persona (SOS-02 AC-03): forma, carattere di controllo e coerenza con nome e cognome.
const FORMA = /^[A-Z]{6}[0-9LMNPQRSTUV]{2}[ABCDEHLMPRST][0-9LMNPQRSTUV]{2}[A-Z][0-9LMNPQRSTUV]{3}[A-Z]$/;
const VALORI_DISPARI = [1, 0, 5, 7, 9, 13, 15, 17, 19, 21, 2, 4, 18, 20, 11, 3, 6, 8, 12, 14, 16, 10, 22, 25, 24, 23];

export const normalizzaCodiceFiscale = (testo: string) => testo.replace(/\s/g, "").toUpperCase();

// null se va bene, altrimenti il messaggio per chi lo ha scritto.
export function erroreCodiceFiscale(codice: string, nome: string, cognome: string): string | null {
  if (!FORMA.test(codice) || carattereDiControllo(codice) !== codice[15]) return "Il codice fiscale non è corretto: controlla di averlo copiato bene.";
  if (codice.slice(0, 3) !== siglaCognome(cognome) || codice.slice(3, 6) !== siglaNome(nome)) return "Il codice fiscale non è coerente con nome e cognome.";
  return null;
}

export function carattereDiControllo(codice: string): string {
  let somma = 0;
  for (let i = 0; i < 15; i++) {
    const c = codice.charCodeAt(i);
    const valore = c < 65 ? c - 48 : c - 65;
    somma += i % 2 === 0 ? VALORI_DISPARI[valore]! : valore;
  }
  return String.fromCharCode(65 + (somma % 26));
}

const lettere = (testo: string) => testo.normalize("NFD").toUpperCase().replace(/[^A-Z]/g, "");
const consonanti = (testo: string) => lettere(testo).replace(/[AEIOU]/g, "");
const vocali = (testo: string) => lettere(testo).replace(/[^AEIOU]/g, "");

export const siglaCognome = (cognome: string) => `${consonanti(cognome)}${vocali(cognome)}XXX`.slice(0, 3);

// Con quattro o più consonanti il nome salta la seconda.
export function siglaNome(nome: string): string {
  const c = consonanti(nome);
  return c.length >= 4 ? `${c[0]}${c[2]}${c[3]}` : `${c}${vocali(nome)}XXX`.slice(0, 3);
}

interface Codici {
  codice_fiscale: string | null;
  avente_diritto_cf: string | null;
}

// Cambia un codice già salvato, o la persona a cui spetta la detrazione. La prima compilazione non conta.
export function detrazioneCambiata(prima: Codici, dopo: Codici): boolean {
  const sostituito = prima.codice_fiscale !== null && prima.codice_fiscale !== dopo.codice_fiscale;
  const era = prima.avente_diritto_cf ?? prima.codice_fiscale;
  return sostituito || (era !== null && era !== (dopo.avente_diritto_cf ?? dopo.codice_fiscale));
}
