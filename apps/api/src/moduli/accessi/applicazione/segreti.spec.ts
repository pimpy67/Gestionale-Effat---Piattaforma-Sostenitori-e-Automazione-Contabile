import { CifraturaSegreti } from "../../../comune/sicurezza/cifratura-segreti";
import { generaToken, impronta, normalizzaEmail } from "./segreti";

describe("Segreti degli accessi", () => {
  it("genera token diversi e lunghi, adatti agli URL", () => {
    const a = generaToken();
    expect(a).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(generaToken()).not.toBe(a);
  });

  it("salva solo l'impronta del token, sempre uguale per lo stesso token", () => {
    const token = generaToken();
    expect(impronta(token)).toBe(impronta(token));
    expect(impronta(token)).not.toContain(token);
    expect(impronta(token)).toHaveLength(64);
  });

  it("confronta le email in minuscolo e senza spazi", () => {
    expect(normalizzaEmail("  Laura.Rossi@Example.ORG ")).toBe("laura.rossi@example.org");
  });

  it("cifra e decifra il segreto TOTP; con un'altra chiave o un dato alterato non si legge", () => {
    const cifratura = new CifraturaSegreti("chiave-di-prova-lunga-almeno-trentadue-caratteri");
    const cifrato = cifratura.cifra("JBSWY3DPEHPK3PXP");
    expect(cifrato).not.toContain("JBSWY3DPEHPK3PXP");
    expect(cifratura.decifra(cifrato)).toBe("JBSWY3DPEHPK3PXP");

    expect(() => new CifraturaSegreti("un'altra-chiave-lunga-almeno-trentadue-caratteri").decifra(cifrato)).toThrow();
    const [iv, etichetta, dati] = cifrato.split(".");
    const alterato = [iv, etichetta, Buffer.from("XXXXXXXXXXXXXXXX").toString("base64url") + dati.slice(22)].join(".");
    expect(() => cifratura.decifra(alterato)).toThrow();
  });
});
