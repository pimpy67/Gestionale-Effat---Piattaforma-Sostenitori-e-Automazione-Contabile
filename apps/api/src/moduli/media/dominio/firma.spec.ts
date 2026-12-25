import { DURATA_LINK_MS, firma, verificaFirma } from "./firma";

const CHIAVE = "chiave-di-prova-lunga-almeno-trentadue-caratteri";
const ID = "0190a000-0000-7000-8000-000000000001";
const CHI = "0190a000-0000-7000-8000-000000000002";
const ADESSO = Date.parse("2026-12-25T10:00:00Z");
const SCADENZA = ADESSO + DURATA_LINK_MS;

describe("link firmati alle foto (NFR-08)", () => {
  it("la firma vale finché il link non scade", () => {
    const f = firma(ID, CHI, SCADENZA, CHIAVE);
    expect(verificaFirma(ID, CHI, SCADENZA, f, CHIAVE, ADESSO + DURATA_LINK_MS - 1)).toBe("valida");
  });

  it("dopo la scadenza il link non vale più", () => {
    const f = firma(ID, CHI, SCADENZA, CHIAVE);
    expect(verificaFirma(ID, CHI, SCADENZA, f, CHIAVE, SCADENZA + 1)).toBe("scaduta");
  });

  it("cambiare la foto, chi chiede o la scadenza invalida la firma", () => {
    const f = firma(ID, CHI, SCADENZA, CHIAVE);
    expect(verificaFirma("0190a000-0000-7000-8000-000000000009", CHI, SCADENZA, f, CHIAVE, ADESSO)).toBe("non_valida");
    expect(verificaFirma(ID, "0190a000-0000-7000-8000-000000000009", SCADENZA, f, CHIAVE, ADESSO)).toBe("non_valida");
    expect(verificaFirma(ID, CHI, SCADENZA + 1000, f, CHIAVE, ADESSO)).toBe("non_valida");
  });

  it("una firma fatta con un'altra chiave non vale", () => {
    const f = firma(ID, CHI, SCADENZA, "un'altra-chiave-di-prova-lunga-almeno-trentadue");
    expect(verificaFirma(ID, CHI, SCADENZA, f, CHIAVE, ADESSO)).toBe("non_valida");
  });

  it("una firma di lunghezza diversa è non valida senza errori", () => {
    expect(verificaFirma(ID, CHI, SCADENZA, "corta", CHIAVE, ADESSO)).toBe("non_valida");
  });

  it("una firma manomessa è non valida anche se il link è scaduto", () => {
    expect(verificaFirma(ID, CHI, SCADENZA, "manomessa", CHIAVE, SCADENZA + 1)).toBe("non_valida");
  });
});
