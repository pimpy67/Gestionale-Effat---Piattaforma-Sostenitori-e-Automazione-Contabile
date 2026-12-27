import { annoDaRinnovare, erroreDataChiusura, promemoriaDovuto, ultimoAnnoScaduto } from "./rinnovi";

describe("rinnovo dell'adozione (FR-ADO-04)", () => {
  it.each([["2026-11-30", null], ["2026-12-01", 2027], ["2027-01-31", 2027], ["2027-02-01", null]])("%s: anno da rinnovare %s", (oggi, anno) => {
    expect(annoDaRinnovare(oggi)).toBe(anno);
  });
  it("due promemoria al massimo, il secondo dal 10 gennaio", () => {
    expect(promemoriaDovuto("2026-12-01", 0)).toBe(true);
    expect(promemoriaDovuto("2026-12-31", 1)).toBe(false);
    expect(promemoriaDovuto("2027-01-09", 1)).toBe(false);
    expect(promemoriaDovuto("2027-01-10", 1)).toBe(true);
    expect(promemoriaDovuto("2027-01-20", 2)).toBe(false);
    expect(promemoriaDovuto("2027-03-01", 0)).toBe(false);
  });
  it("dal 1° febbraio l'anno non pagato è non rinnovato", () => {
    expect(ultimoAnnoScaduto("2027-01-31")).toBe(2026);
    expect(ultimoAnnoScaduto("2027-02-01")).toBe(2027);
  });
  it("la chiusura non è nel futuro né prima dell'inizio", () => {
    expect(erroreDataChiusura("2027-01-02", "2027-01-01", "2027-01-02")).toBeNull();
    expect(erroreDataChiusura("2027-01-03", "2027-01-01", "2027-01-02")).toMatch(/futuro/);
    expect(erroreDataChiusura("2026-12-31", "2027-01-01", "2027-01-02")).toMatch(/inizio/);
  });
});
