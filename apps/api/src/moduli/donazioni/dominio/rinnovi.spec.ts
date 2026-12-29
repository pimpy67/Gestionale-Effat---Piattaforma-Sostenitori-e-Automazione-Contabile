import { annoDaRinnovare, annoDelPrimoPagamento, entroQuando, erroreDataChiusura, promemoriaDovuto, ultimoAnnoScaduto } from "./rinnovi";
import { PREDEFINITE } from "../../impostazioni/dominio/impostazioni";

const { rinnovo } = PREDEFINITE;

describe("rinnovo dell'adozione (FR-ADO-04)", () => {
  it.each([["2026-10-31", null], ["2026-11-01", 2027], ["2026-12-31", 2027], ["2027-01-31", 2027], ["2027-02-01", null]])("%s: anno da rinnovare %s", (oggi, anno) => {
    expect(annoDaRinnovare(oggi, rinnovo)).toBe(anno);
  });
  it.each([["2026-10-31", 0, null], ["2026-11-01", 0, 1], ["2026-11-30", 1, null], ["2026-12-01", 1, 2], ["2026-12-01", 0, 2], ["2026-12-02", 2, null], ["2027-01-20", 0, 2], ["2027-03-01", 0, null]])("%s, già arrivato al %s: promemoria %s", (oggi, inviati, quale) => {
    expect(promemoriaDovuto(oggi, inviati, rinnovo)).toBe(quale);
  });
  it.each([["2026-11-01", "10 dicembre"], ["2026-12-10", "10 dicembre"], ["2026-12-11", null], ["2027-01-05", null]])("%s: pagare entro %s", (oggi, entro) => {
    expect(entroQuando(oggi, rinnovo)).toBe(entro);
  });
  it.each([["2026-01-01", 2026], ["2026-10-31", 2026], ["2026-11-01", 2027], ["2026-12-31", 2027]])("chi adotta il %s paga il %s", (giorno, anno) => {
    expect(annoDelPrimoPagamento(giorno, rinnovo)).toBe(anno);
  });
  it("dal 1° febbraio l'anno non pagato è non rinnovato", () => {
    expect(ultimoAnnoScaduto("2027-01-31", rinnovo)).toBe(2026);
    expect(ultimoAnnoScaduto("2027-02-01", rinnovo)).toBe(2027);
  });
  it("la chiusura non è nel futuro né prima dell'inizio", () => {
    expect(erroreDataChiusura("2027-01-02", "2027-01-01", "2027-01-02")).toBeNull();
    expect(erroreDataChiusura("2027-01-03", "2027-01-01", "2027-01-02")).toMatch(/futuro/);
    expect(erroreDataChiusura("2026-12-31", "2027-01-01", "2027-01-02")).toMatch(/inizio/);
  });
});
