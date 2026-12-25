import { consensiEffettivi, moduloCorrente, type ModuloConsenso, type Scopo } from "./consensi";

const TUTTI_SI: Record<Scopo, boolean> = { padrino: true, pubblicazione: true, compleanno: true, salute: true };
const NESSUNA_REVOCA: Record<Scopo, Date | null> = { padrino: null, pubblicazione: null, compleanno: null, salute: null };

function modulo(firmato: string, scopi = TUTTI_SI, revocati = NESSUNA_REVOCA): ModuloConsenso {
  return { firmatoIl: new Date(firmato), scopi, revocatiIl: revocati };
}

describe("consensi della famiglia (FR-CON-01)", () => {
  it("senza modulo caricato tutte le caselle valgono no", () => {
    expect(consensiEffettivi(null)).toEqual({ padrino: false, pubblicazione: false, compleanno: false, salute: false });
  });

  it("con il modulo firmato e nessuna revoca valgono le caselle segnate", () => {
    expect(consensiEffettivi(modulo("2026-12-01"))).toEqual(TUTTI_SI);
  });

  it("una casella segnata no resta no", () => {
    const scopi = { ...TUTTI_SI, salute: false };
    expect(consensiEffettivi(modulo("2026-12-01", scopi)).salute).toBe(false);
  });

  it("una revoca ha effetto subito, solo sul suo scopo", () => {
    const revocati = { ...NESSUNA_REVOCA, pubblicazione: new Date("2026-12-20") };
    expect(consensiEffettivi(modulo("2026-12-01", TUTTI_SI, revocati))).toEqual({
      padrino: true,
      pubblicazione: false,
      compleanno: true,
      salute: true,
    });
  });

  it("per la famiglia conta il modulo più recente", () => {
    const vecchio = modulo("2026-01-10", { ...TUTTI_SI, padrino: false });
    const nuovo = modulo("2026-12-01");
    expect(moduloCorrente([vecchio, nuovo])).toBe(nuovo);
    expect(moduloCorrente([])).toBeNull();
  });
});
