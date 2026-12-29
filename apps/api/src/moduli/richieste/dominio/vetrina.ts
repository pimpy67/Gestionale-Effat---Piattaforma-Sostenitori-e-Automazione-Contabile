// Che cosa mostra la vetrina di una richiesta (SOS-03, FR-SOS-02, FR-CON-01).

// Le richieste sostenute restano in vetrina con "Sostenuto" per i giorni scelti nelle impostazioni, poi spariscono (AC-03).
export function sostenuteDal(adesso: Date, giorni: number): Date {
  return new Date(adesso.getTime() - giorni * 24 * 60 * 60 * 1000);
}

export interface Contenuti {
  titolo: string;
  storia: string;
  fotoIds: string[];
}

// Senza il consenso alla pubblicazione restano solo nome ed età: dire no non toglie l'aiuto (AC-04).
export function contenutiVisibili(contenuti: Contenuti, consensoPubblicazione: boolean): { titolo: string | null; storia: string | null; fotoIds: string[] } {
  return consensoPubblicazione ? contenuti : { titolo: null, storia: null, fotoIds: [] };
}
