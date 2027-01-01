// Dopo l'accesso si torna alla pagina di partenza (SOS-01 AC-02), ma solo dentro l'app:
// un indirizzo esterno nel parametro "ritorno" porterebbe l'utente su un altro sito.
export function percorsoRitorno(parametro: string | null, predefinito = "/area-riservata"): string {
  if (!parametro || !parametro.startsWith("/") || parametro.startsWith("//") || parametro.includes("\\")) {
    return predefinito;
  }
  return parametro;
}

// La richiesta da cui si era partiti, letta dal percorso /vetrina/RIC-… o dal solo codice. Niente altro passa.
export function richiestaDa(valore: string | null): string | null {
  return /^(?:\/vetrina\/)?(RIC-\d{4,10})$/.exec(valore ?? "")?.[1] ?? null;
}

// Chi si registra partendo da una richiesta ci torna dopo la conferma dell'email (SOS-01 AC-02).
export function versoRegistrazione(valore: string | null): string {
  const richiesta = richiestaDa(valore);
  return richiesta ? `/registrazione?richiesta=${richiesta}` : "/registrazione";
}

export function conRitorno(destinazione: string, ritorno: string): string {
  return `${destinazione}?ritorno=${encodeURIComponent(ritorno)}`;
}
