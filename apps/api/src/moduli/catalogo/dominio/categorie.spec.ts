import { costoValido, puoCancellare } from "./categorie";

describe("categorie: regole del dominio (PRD FR-CAT-01, FR-INT-04)", () => {
  it("si cancella solo se non è mai stata usata", () => {
    expect(puoCancellare(0)).toBe(true);
    expect(puoCancellare(1)).toBe(false);
    expect(puoCancellare(12)).toBe(false);
  });

  it("il costo di listino è un intero in centesimi, maggiore di zero, oppure vuoto", () => {
    expect(costoValido(null)).toBe(true);
    expect(costoValido(undefined)).toBe(true);
    expect(costoValido(0)).toBe(false);
    expect(costoValido(1000)).toBe(true);
    expect(costoValido(-1)).toBe(false);
    expect(costoValido(10.5)).toBe(false);
  });
});
