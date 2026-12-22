import createClient from "openapi-fetch";
import type { components, paths } from "./schema-api";

// Sessione dell'app (PRD cap. 13.1): il token di accesso sta solo in memoria, mai nel
// localStorage; il token di rinnovo è nel cookie protetto, che il codice della pagina non legge.
export type DatiSessione = components["schemas"]["SessioneRisposta"];
type Ascoltatore = (nuova: DatiSessione | null, precedente: DatiSessione | null) => void;

// Si rinnova un minuto prima della scadenza dei 15 minuti del token di accesso.
export const ANTICIPO_RINNOVO_MS = 60_000;

// Client senza sessione, per le sole chiamate al rinnovo e all'uscita (evita giri a vuoto).
const clientBase = createClient<paths>({ baseUrl: window.location.origin, fetch: (richiesta) => fetch(richiesta) });

let corrente: DatiSessione | null = null;
let rinnovoInCorso: Promise<boolean> | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;
const ascoltatori = new Set<Ascoltatore>();

export function tokenAccesso(): string | null {
  return corrente?.tokenAccesso ?? null;
}

export function impostaSessione(nuova: DatiSessione | null): void {
  const precedente = corrente;
  corrente = nuova;
  clearTimeout(timer);
  if (nuova) {
    const attesa = new Date(nuova.scadenzaAccesso).getTime() - Date.now() - ANTICIPO_RINNOVO_MS;
    timer = setTimeout(() => void rinnova(), Math.max(attesa, 0));
  }
  ascoltatori.forEach((ascoltatore) => ascoltatore(nuova, precedente));
}

export function ascolta(ascoltatore: Ascoltatore): () => void {
  ascoltatori.add(ascoltatore);
  return () => ascoltatori.delete(ascoltatore);
}

// Un solo rinnovo alla volta: il token di rinnovo è monouso, e usarlo due volte
// chiuderebbe tutte le sessioni dell'utente (riconoscimento del riuso, cap. 13.1).
export function rinnova(): Promise<boolean> {
  rinnovoInCorso ??= (async () => {
    try {
      const { data } = await clientBase.POST("/api/v1/auth/rinnovo");
      impostaSessione(data ?? null);
      return Boolean(data);
    } catch {
      return false; // rete assente: la sessione resta com'è, si riproverà
    } finally {
      rinnovoInCorso = null;
    }
  })();
  return rinnovoInCorso;
}

export async function esci(): Promise<void> {
  try {
    await clientBase.POST("/api/v1/auth/uscita");
  } finally {
    impostaSessione(null);
  }
}
