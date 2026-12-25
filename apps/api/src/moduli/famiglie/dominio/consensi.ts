// Le quattro caselle del modulo di consenso (FR-CON-01). Ogni scopo si applica da solo.
export const SCOPI = ["padrino", "pubblicazione", "compleanno", "salute"] as const;
export type Scopo = (typeof SCOPI)[number];
export type Caselle = Record<Scopo, boolean>;

// Un modulo firmato dalla famiglia: le caselle come le ha segnate, e la data di revoca per ogni scopo.
export interface ModuloConsenso {
  firmatoIl: Date;
  scopi: Caselle;
  revocatiIl: Record<Scopo, Date | null>;
}

// Il modulo più recente è quello che vale.
export function moduloCorrente(moduli: ModuloConsenso[]): ModuloConsenso | null {
  if (moduli.length === 0) return null;
  return moduli.reduce((piuRecente, m) => (m.firmatoIl > piuRecente.firmatoIl ? m : piuRecente));
}

// Senza modulo, o con una casella no, o con una revoca, lo scopo non vale (FR-CON-01: senza modulo tutte le caselle valgono "no").
export function consensiEffettivi(modulo: ModuloConsenso | null): Caselle {
  return SCOPI.reduce((esito, scopo) => {
    esito[scopo] = modulo !== null && modulo.scopi[scopo] && modulo.revocatiIl[scopo] === null;
    return esito;
  }, {} as Caselle);
}
