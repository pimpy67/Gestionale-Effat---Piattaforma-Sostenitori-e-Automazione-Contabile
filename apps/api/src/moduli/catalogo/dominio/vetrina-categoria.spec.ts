import { idFoto, inEvidenza, percorsiPossibili, percorsoFoto } from "./vetrina-categoria";

describe("categoria in vetrina (FR-CAT-02)", () => {
  it("dal percorso si ricava l'id della foto, e dall'id i percorsi possibili", () => {
    const percorso = percorsoFoto("jpg");
    expect(percorsiPossibili(idFoto(percorso)!)).toContain(percorso);
    expect(idFoto(null)).toBeNull();
    expect(idFoto("foto/00000000-0000-4000-8000-000000000000.jpg")).toBeNull();
  });

  it.each([
    [null, false],
    ["2027-01-05", false],
    ["2027-01-06", true],
    ["2027-01-07", true],
  ])("fino al %s, il 6 gennaio: %s", (finoAl, atteso) => {
    expect(inEvidenza(finoAl ? new Date(finoAl) : null, "2027-01-06")).toBe(atteso);
  });
});
