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

// In quali stati si può salvare una modifica (AMM-01 AC-04, FR-INT-04). Il primo pagamento porta la richiesta a "sostenuta":
// da lì costo e categoria (che decide il capitolo) restano congelati, testi e foto no. Una richiesta approvata non resta senza storia.
export function statiModificabili(cambi: { costoOCategoria?: boolean; storiaVuota?: boolean } = {}): StatoRichiesta[] {
  if (cambi.storiaVuota) return ["bozza"];
  if (cambi.costoOCategoria) return ["bozza", "aperta"];
  return ["bozza", "aperta", "sostenuta"];
}

// Perché la modifica non si può fare in questo stato, oppure null.
export function erroreModifica(stato: StatoRichiesta, cambi: { costoOCategoria?: boolean; storiaVuota?: boolean } = {}): string | null {
  if (statiModificabili(cambi).includes(stato)) return null;
  if (stato === "chiusa") return "La richiesta è chiusa: non si modifica più.";
  if (cambi.storiaVuota) return "La richiesta è già approvata: la storia non può restare vuota.";
  return "La richiesta ha già ricevuto un pagamento: costo e categoria non si cambiano più.";
}

// Che cosa manca per approvare una bozza (AMM-01 AC-01 e AC-02). Tutto insieme, così si sistema in una volta sola.
export function mancaPerApprovare(richiesta: { storia: string; moduloCaricato: boolean; bambino: { stato: string; codice: string | null } | null }): string[] {
  const manca: string[] = [];
  if (!richiesta.moduloCaricato) manca.push("Manca il modulo di consenso della famiglia: caricalo nella sua scheda.");
  if (!richiesta.storia.trim()) manca.push("Manca la storia.");
  if (richiesta.bambino && richiesta.bambino.stato !== "attivo") manca.push("Il bambino non è più nel programma.");
  // Il codice BAM serve nella causale del bonifico (FR-COD-01, FR-SOS-01).
  else if (richiesta.bambino && !richiesta.bambino.codice) manca.push("La scheda del bambino è da confermare: riceve il codice alla conferma.");
  return manca;
}

// Anni compiuti: il volontario vede l'età, non la data di nascita (Allegato B, scheda bambino). Giorni "AAAA-MM-GG".
export function anniCompiuti(nascita: string, oggi: string): number {
  const anni = Number(oggi.slice(0, 4)) - Number(nascita.slice(0, 4));
  return oggi.slice(5) < nascita.slice(5) ? anni - 1 : anni;
}

// Il testo cercato, parola per parola: "grace lira" trova Grace del villaggio Lira.
export function parole(testo: string): string[] {
  return testo.trim().split(/\s+/).filter(Boolean).slice(0, 5);
}
