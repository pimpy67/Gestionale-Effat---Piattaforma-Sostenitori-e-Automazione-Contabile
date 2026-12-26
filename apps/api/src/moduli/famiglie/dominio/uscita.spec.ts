import { erroreDataUscita, oggiInItalia } from "./uscita";

describe("uscita dal programma (AMM-02 AC-04)", () => {
  it("accetta le date fra la nascita e oggi, estremi compresi", () => {
    expect(erroreDataUscita("2026-12-26", "2016-03-14", "2026-12-26")).toBeNull();
    expect(erroreDataUscita("2016-03-14", "2016-03-14", "2026-12-26")).toBeNull();
    expect(erroreDataUscita("2026-12-27", "2016-03-14", "2026-12-26")).toMatch("futuro");
    expect(erroreDataUscita("2016-03-13", "2016-03-14", "2026-12-26")).toMatch("nascita");
  });

  it("oggi è il giorno in Italia, non quello UTC", () => {
    expect(oggiInItalia(new Date("2026-12-26T23:30:00Z"))).toBe("2026-12-27");
    expect(oggiInItalia(new Date("2026-07-01T21:30:00Z"))).toBe("2026-07-01");
  });
});
