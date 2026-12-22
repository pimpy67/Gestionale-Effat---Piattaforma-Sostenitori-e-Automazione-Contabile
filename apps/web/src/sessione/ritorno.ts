// Dopo l'accesso si torna alla pagina di partenza (SOS-01 AC-02), ma solo dentro l'app:
// un indirizzo esterno nel parametro "ritorno" porterebbe l'utente su un altro sito.
export function percorsoRitorno(parametro: string | null, predefinito = "/area-riservata"): string {
  if (!parametro || !parametro.startsWith("/") || parametro.startsWith("//") || parametro.includes("\\")) {
    return predefinito;
  }
  return parametro;
}

export function conRitorno(destinazione: string, ritorno: string): string {
  return `${destinazione}?ritorno=${encodeURIComponent(ritorno)}`;
}
