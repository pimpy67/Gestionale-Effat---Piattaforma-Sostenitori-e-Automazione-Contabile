import { describe, expect, it } from "vitest";
import { erroreScansione, LIMITE_SCANSIONE_BYTE } from "./scansione";

const file = (tipo: string, byte = 100) => new File([new Uint8Array(byte)], "modulo", { type: tipo });

describe("scansione del modulo lato browser (FR-CON-01)", () => {
  it("accetta PDF, JPG e PNG entro il limite", () => {
    expect(erroreScansione(file("application/pdf"))).toBeNull();
    expect(erroreScansione(file("image/jpeg"))).toBeNull();
    expect(erroreScansione(file("image/png"))).toBeNull();
  });

  it("segnala il file mancante, il tipo sbagliato e la dimensione", () => {
    expect(erroreScansione(undefined)).toBe("scansioneMancante");
    expect(erroreScansione(file("text/html"))).toBe("scansioneTipo");
    expect(erroreScansione(file("application/pdf", LIMITE_SCANSIONE_BYTE + 1))).toBe("scansioneGrande");
  });
});
