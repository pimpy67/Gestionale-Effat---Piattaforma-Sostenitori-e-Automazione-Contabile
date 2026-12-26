// Le richieste personali di sostegno (AMM-01, FR-CAT-01).
export const STATI_RICHIESTA = ["bozza", "aperta", "sostenuta", "chiusa"] as const;
export type StatoRichiesta = (typeof STATI_RICHIESTA)[number];

// Perché una categoria non va bene per una richiesta, oppure null: le voci fisse e le categorie solo social non hanno richieste.
export function erroreCategoria(categoria: { tipo: string } | null): string | null {
  if (!categoria) return "La categoria indicata non esiste.";
  return categoria.tipo === "richiesta_personale" ? null : "Questa categoria non è per le richieste personali.";
}

// Chi è uscito dal programma non si propone a nuovi sostenitori.
export function erroreBambino(bambino: { stato: string } | null): string | null {
  if (!bambino) return "Il bambino indicato non esiste.";
  return bambino.stato === "attivo" ? null : "Il bambino non è più nel programma: non si possono creare richieste per lui.";
}

// Una richiesta è per un bambino oppure per una famiglia, mai per tutti e due.
export function unSoloBeneficiario(dati: { bambinoId?: string; famigliaId?: string }): boolean {
  return (dati.bambinoId === undefined) !== (dati.famigliaId === undefined);
}

// Le foto richieste devono essere tutte tra quelle che si possono pubblicare per questo beneficiario (FR-FOTO-01, FR-CON-01).
export function erroreFoto(scelte: string[], pubblicabili: string[], consensoPubblicazione: boolean): string | null {
  if (scelte.length === 0) return null; // togliere le foto è sempre permesso
  if (!consensoPubblicazione) return "Manca il consenso della famiglia alla pubblicazione: la richiesta va in vetrina senza foto.";
  return scelte.every((id) => pubblicabili.includes(id)) ? null : "Si possono scegliere solo le foto pubbliche di chi riceve l'aiuto.";
}

// Il testo cercato, parola per parola: "grace lira" trova Grace del villaggio Lira.
export function parole(testo: string): string[] {
  return testo.trim().split(/\s+/).filter(Boolean).slice(0, 5);
}
