import { annualitaIniziali, erroreAnni } from "./padrini-storici";

describe("padrini storici (AMM-09)", () => {
  it("accetta solo adozioni ancora attive", () => {
    expect(erroreAnni(2019, 2026, 2026)).toBeNull();
    expect(erroreAnni(2026, 2027, 2026)).toBeNull();
    expect(erroreAnni(2019, 2025, 2026)).toBeNull();
    expect(erroreAnni(2027, 2027, 2026)?.campo).toBe("dal");
    for (const [dal, ultimo] of [[2026, 2025], [2019, 2028], [2019, 2024]] as const) expect(erroreAnni(dal, ultimo, 2026)?.campo).toBe("ultimoAnnoPagato");
  });

  it("apre l'anno in corso se non è ancora pagato", () => {
    expect(annualitaIniziali(2025, 2026)).toEqual([{ anno: 2025, stato: "pagata" }, { anno: 2026, stato: "in_attesa" }]);
    expect(annualitaIniziali(2026, 2026)).toEqual([{ anno: 2026, stato: "pagata" }]);
    expect(annualitaIniziali(2027, 2026)).toEqual([{ anno: 2027, stato: "pagata" }]);
  });
});
