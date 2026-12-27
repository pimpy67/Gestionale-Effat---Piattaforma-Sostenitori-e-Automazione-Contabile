import { mesiFa, tipiVisibili } from "./cose-da-fare";

describe("cose da fare (VOL-03)", () => {
  it("il volontario vede solo i tipi dei suoi permessi, l'amministratore tutti (AC-04)", () => {
    expect(tipiVisibili(true, [])).toEqual(["prove", "scheda", "bozza"]);
    expect(tipiVisibili(false, ["carica_prove", "pubblica_social"])).toEqual(["prove"]);
    expect(tipiVisibili(false, ["carica_prove"], "scheda")).toEqual([]);
    expect(tipiVisibili(true, [], "bozza")).toEqual(["bozza"]);
  });
  it("sei mesi fa, anche a fine mese", () => {
    expect(mesiFa(new Date("2026-12-27T10:00:00Z"), 6).toISOString()).toBe("2026-06-27T10:00:00.000Z");
    expect(mesiFa(new Date("2026-08-31T10:00:00Z"), 6).toISOString()).toBe("2026-02-28T10:00:00.000Z");
  });
});
