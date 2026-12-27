// La causale standard del bonifico (FR-SOS-01, FR-FIS-01): al massimo 140 caratteri, solo quelli accettati
// dalle banche nei bonifici SEPA. Per questo il trattino è quello semplice e le lettere non hanno accenti.
export const MASSIMO_CAUSALE = 140;

export interface AventeDiritto {
  nome: string | null;
  cognome: string | null;
  codiceFiscale: string | null;
}

export interface VoceCausale {
  adozione: boolean;
  codiceBambino: string | null;
  codiceRichiesta: string | null;
  categoria: string;
}

// "conNome": la detrazione spetta a una persona diversa da chi dona.
export function causaleStandard(chi: AventeDiritto, conNome: boolean, voci: VoceCausale[]): string {
  const inizio = ["EROGAZIONE LIBERALE"];
  if (chi.codiceFiscale) inizio.push(`CF ${chi.codiceFiscale}`);
  if (conNome) inizio.push(pulisci(`${chi.nome ?? ""} ${chi.cognome ?? ""}`).slice(0, 50).trim());
  const testa = `${inizio.join(" - ")} - `;
  const nomi = voci.map(nomeVoce);
  // Se non ci stanno tutte si dice quante mancano: l'elenco completo resta nella donazione.
  for (let quante = nomi.length; quante > 0; quante--) {
    const altre = nomi.length - quante;
    const testo = `${testa}${nomi.slice(0, quante).join(", ")}${altre ? ` E ALTRE ${altre}` : ""}`;
    if (testo.length <= MASSIMO_CAUSALE) return testo;
  }
  return `${testa}${nomi.length === 1 ? nomi[0] : `${nomi.length} VOCI`}`.slice(0, MASSIMO_CAUSALE).trim();
}

function nomeVoce(voce: VoceCausale): string {
  if (voce.adozione && voce.codiceBambino) return `ADOZIONE ${voce.codiceBambino}`;
  const categoria = pulisci(voce.categoria);
  return voce.codiceRichiesta ? `${categoria} ${voce.codiceRichiesta}` : categoria;
}

const pulisci = (testo: string) =>
  testo.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase().replace(/[^A-Z0-9 .']/g, " ").replace(/\s+/g, " ").trim();
