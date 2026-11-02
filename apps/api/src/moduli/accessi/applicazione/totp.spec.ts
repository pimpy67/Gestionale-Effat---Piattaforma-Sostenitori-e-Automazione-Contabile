import { codiceHotp, codiceTotp, codificaBase32, decodificaBase32, generaSegretoTotp, indirizzoOtpauth, verificaTotp } from "./totp";

// Vettori di prova ufficiali: RFC 4226 (appendice D) e RFC 6238 (appendice B).
const SEGRETO_RFC = Buffer.from("12345678901234567890", "ascii");
const SEGRETO_RFC_BASE32 = codificaBase32(SEGRETO_RFC);

describe("TOTP (verifica in due passaggi, FR-SEC-01)", () => {
  it("codifica e decodifica in base32 come l'RFC 4648", () => {
    expect(codificaBase32(Buffer.from("foobar"))).toBe("MZXW6YTBOI");
    expect(decodificaBase32("MZXW6YTBOI").toString()).toBe("foobar");
    expect(decodificaBase32("mzxw 6ytb oi====").toString()).toBe("foobar");
  });

  it("calcola i codici HOTP dell'RFC 4226", () => {
    const attesi = ["755224", "287082", "359152", "969429", "338314", "254676", "287922", "162583", "399871", "520489"];
    attesi.forEach((codice, contatore) => expect(codiceHotp(SEGRETO_RFC, contatore)).toBe(codice));
  });

  it("calcola i codici TOTP a 8 cifre dell'RFC 6238 (SHA-1)", () => {
    expect(codiceTotp(SEGRETO_RFC_BASE32, new Date(59 * 1000), 8)).toBe("94287082");
    expect(codiceTotp(SEGRETO_RFC_BASE32, new Date(1111111109 * 1000), 8)).toBe("07081804");
    expect(codiceTotp(SEGRETO_RFC_BASE32, new Date(1234567890 * 1000), 8)).toBe("89005924");
    expect(codiceTotp(SEGRETO_RFC_BASE32, new Date(20000000000 * 1000), 8)).toBe("65353130");
  });

  it("accetta il codice del periodo attuale e di quelli vicini, non di quelli lontani", () => {
    const segreto = generaSegretoTotp();
    const adesso = new Date("2026-11-02T10:00:15Z");
    const codice = codiceTotp(segreto, adesso);
    expect(verificaTotp(segreto, codice, adesso)).toBe(true);
    expect(verificaTotp(segreto, codice, new Date(adesso.getTime() + 30_000))).toBe(true);
    expect(verificaTotp(segreto, codice, new Date(adesso.getTime() + 90_000))).toBe(false);
  });

  it("rifiuta codici che non sono di 6 cifre", () => {
    const segreto = generaSegretoTotp();
    expect(verificaTotp(segreto, "12345", new Date())).toBe(false);
    expect(verificaTotp(segreto, "abcdef", new Date())).toBe(false);
  });

  it("genera segreti di 160 bit e un indirizzo otpauth per il QR code", () => {
    const segreto = generaSegretoTotp();
    expect(decodificaBase32(segreto)).toHaveLength(20);
    const indirizzo = new URL(indirizzoOtpauth(segreto, "anna@example.org"));
    expect(indirizzo.protocol).toBe("otpauth:");
    expect(indirizzo.searchParams.get("secret")).toBe(segreto);
    expect(indirizzo.searchParams.get("issuer")).toBe("Effatà");
  });
});
