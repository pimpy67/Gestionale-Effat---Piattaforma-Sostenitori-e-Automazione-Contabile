import { contenutiVisibili, sostenuteDal } from "./vetrina";

describe("vetrina (SOS-03)", () => {
  it("le sostenute restano 30 giorni (AC-03)", () => {
    expect(sostenuteDal(new Date("2026-12-31T10:00:00Z"), 30)).toEqual(new Date("2026-12-01T10:00:00Z"));
  });

  it("senza consenso alla pubblicazione niente titolo, storia e foto (AC-04)", () => {
    const contenuti = { titolo: "La scuola di Grace", storia: "Vuole studiare.", fotoIds: ["f1"] };
    expect(contenutiVisibili(contenuti, true)).toEqual(contenuti);
    expect(contenutiVisibili(contenuti, false)).toEqual({ titolo: null, storia: null, fotoIds: [] });
  });
});
