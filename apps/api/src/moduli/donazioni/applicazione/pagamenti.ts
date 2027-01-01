import type { Metadati } from "../dominio/voci-carta";

export interface SessionePagamento {
  id: string;
  pagamentoId: string | null; // l'identificativo del pagamento: unico, evita i doppioni
  pagata: boolean;
  importoCentesimi: number;
  metodo: "carta" | "satispay";
  pagataIl: Date | null;
  metadati: Metadati;
}

export interface NuovaSessione {
  email: string;
  righe: { nome: string; importoCentesimi: number }[];
  metadati: Metadati;
  scade: Date;
  urlRitorno: string;
  urlAnnulla: string;
}

export class PagamentiNonDisponibili extends Error {}
export class FirmaNonValida extends Error {}

// Il fornitore dei pagamenti con carta (FR-PAG-01). Nei test se ne usa uno finto.
export abstract class Pagamenti {
  abstract get attivi(): boolean; // falso finché manca la chiave del fornitore
  // Restituisce l'indirizzo della pagina sicura: i dati della carta non passano mai da qui (SOS-04 AC-05).
  abstract crea(sessione: NuovaSessione): Promise<string>;
  abstract leggi(id: string): Promise<SessionePagamento | null>;
  // La sessione di cui parla una notifica firmata; null se riguarda altro.
  abstract daNotifica(corpo: Buffer, firma: string): { id: string; metadati: Metadati } | null;
  abstract concluseDal(giorno: Date): Promise<SessionePagamento[]>;
}
