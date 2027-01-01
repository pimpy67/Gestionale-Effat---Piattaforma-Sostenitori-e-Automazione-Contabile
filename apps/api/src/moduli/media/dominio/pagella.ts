// Data di un contenuto e dati della pagella (FR-FOTO-02). Le date sono giorni "AAAA-MM-GG", che si confrontano come testo.

export interface VotoLetto {
  materia: string;
  voto: number;
  massimo: number;
}

export interface DatiPagella {
  anno: number;
  trimestre: number;
  classe: string | null;
  posizione: number | null;
  alunni: number | null;
  commento: string | null;
  voti: VotoLetto[];
}

// null se la data va bene: niente futuro, e niente anni battuti male.
export function erroreData(data: string, oggi: string): string | null {
  const giorno = new Date(`${data}T00:00:00Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data) || Number.isNaN(giorno.getTime()) || giorno.toISOString().slice(0, 10) !== data) return "La data non è valida.";
  if (data > oggi) return "La data non può essere nel futuro.";
  if (data < "2000-01-01") return "La data è troppo vecchia: controlla l'anno.";
  return null;
}

export function errorePagella(dati: DatiPagella, oggi: string): string | null {
  if (dati.anno > Number(oggi.slice(0, 4))) return "L'anno non può essere nel futuro.";
  if (dati.posizione !== null && dati.alunni !== null && dati.posizione > dati.alunni) return "La posizione non può superare il numero di alunni.";
  if (dati.voti.some((v) => v.voto > v.massimo)) return "Un voto non può superare il suo massimo.";
  return null;
}

// Il totale è sempre la somma dei voti scritti: null se non ce ne sono.
export function totale(voti: VotoLetto[]): { punti: number; massimo: number } | null {
  if (voti.length === 0) return null;
  return { punti: voti.reduce((s, v) => s + v.voto, 0), massimo: voti.reduce((s, v) => s + v.massimo, 0) };
}
