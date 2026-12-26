import { erroreBambino, erroreCategoria, parole, unSoloBeneficiario } from "./richieste";

describe("richieste di sostegno (AMM-01, FR-CAT-01)", () => {
  it("vanno bene solo le categorie delle richieste personali", () => {
    expect(erroreCategoria({ tipo: "richiesta_personale" })).toBeNull();
    expect(erroreCategoria({ tipo: "voce_fissa" })).toMatch("non è per le richieste personali");
    expect(erroreCategoria(null)).toMatch("non esiste");
  });

  it("niente richieste per chi non è più nel programma", () => {
    expect(erroreBambino({ stato: "attivo" })).toBeNull();
    expect(erroreBambino({ stato: "uscito" })).toMatch("non è più nel programma");
    expect(erroreBambino(null)).toMatch("non esiste");
  });

  it("il beneficiario è uno solo: un bambino oppure una famiglia", () => {
    expect(unSoloBeneficiario({ bambinoId: "b" })).toBe(true);
    expect(unSoloBeneficiario({ famigliaId: "f" })).toBe(true);
    expect(unSoloBeneficiario({})).toBe(false);
    expect(unSoloBeneficiario({ bambinoId: "b", famigliaId: "f" })).toBe(false);
  });

  it("la ricerca ignora gli spazi in più", () => {
    expect(parole("  Grace   Lira ")).toEqual(["Grace", "Lira"]);
    expect(parole(" ")).toEqual([]);
  });
});
