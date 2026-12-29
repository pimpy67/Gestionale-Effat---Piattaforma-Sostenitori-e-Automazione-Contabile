import { righeCsv } from "../../../comune/elenchi/csv";
import { eGiorno, fraDate, fraIstanti, inizioGiorno, leggiPeriodo, limiti } from "../../../comune/elenchi/periodo";

describe("periodo della vista d'insieme (FR-DASH-01)", () => {
  const adesso = new Date("2026-12-31T23:30:00Z"); // in Italia è già il 2027

  it("senza scelta è l'anno in corso in Italia", () => {
    expect(leggiPeriodo(undefined, undefined, adesso)).toEqual({ dal: "2027-01-01", al: "2027-01-01" });
    expect(leggiPeriodo(undefined, "2026-06-30", adesso)).toEqual({ dal: "2026-01-01", al: "2026-06-30" });
    expect(typeof leggiPeriodo("2026-07-01", "2026-06-30", adesso)).toBe("string");
  });

  it("i giorni cominciano a mezzanotte in Italia, anche quando cambia l'ora", () => {
    expect(inizioGiorno("2026-01-15").toISOString()).toBe("2026-01-14T23:00:00.000Z");
    expect(inizioGiorno("2026-07-15").toISOString()).toBe("2026-07-14T22:00:00.000Z");
    // Il 29 marzo 2026 dura 23 ore, il 25 ottobre 25.
    const ore = (giorno: string) => (+limiti({ dal: giorno, al: giorno }).lt - +limiti({ dal: giorno, al: giorno }).gte) / 3_600_000;
    expect([ore("2026-03-29"), ore("2026-10-25"), ore("2026-05-01")]).toEqual([23, 25, 24]);
  });

  it("riconosce solo i giorni veri", () => {
    expect(["2026-02-28", "2026-02-30", "2026-13-01", "ieri", "2026-1-1"].map(eGiorno)).toEqual([true, false, false, false, false]);
  });
});

describe("file CSV (FR-REP-01)", () => {
  it("separa con il punto e virgola e protegge testi e formule", () => {
    expect(righeCsv([["Nome", "Nota"], ["Rossi; Anna", 'detta "Nina"'], ["=1+1", null]])).toBe('Nome;Nota\r\n"Rossi; Anna";"detta ""Nina"""\r\n\'=1+1;\r\n');
  });

  it("un elenco si filtra anche con una data sola (FR-REP-01)", () => {
    expect(fraIstanti()).toBeUndefined();
    expect(fraIstanti("2026-07-01")).toEqual({ gte: new Date("2026-06-30T22:00:00Z"), lt: undefined });
    expect(fraIstanti(undefined, "2026-12-31")).toEqual({ gte: undefined, lt: new Date("2026-12-31T23:00:00Z") });
    expect(fraDate("2026-01-01", "2026-12-31")).toEqual({ gte: new Date("2026-01-01"), lte: new Date("2026-12-31") });
    expect(() => fraDate("2026-02-01", "2026-01-01")).toThrow();
  });
});
