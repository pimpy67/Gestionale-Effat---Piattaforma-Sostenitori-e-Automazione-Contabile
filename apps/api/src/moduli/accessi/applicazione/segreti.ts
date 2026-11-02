import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";

// Token casuali per i link monouso e i token di rinnovo: 32 byte, in formato adatto agli URL.
export function generaToken(): string {
  return randomBytes(32).toString("base64url");
}

// Nel database va solo l'impronta del token: chi legge il database non può usarlo (cap. 12.1).
export function impronta(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function normalizzaEmail(email: string): string {
  return email.trim().toLowerCase();
}

// Cifratura del segreto TOTP (AES-256-GCM): senza la chiave del server il segreto
// letto dal database o da un backup non serve a generare codici.
export class CifraturaSegreti {
  private readonly chiave: Buffer;

  constructor(chiaveTesto: string) {
    this.chiave = createHash("sha256").update(chiaveTesto).digest();
  }

  cifra(testo: string): string {
    const iv = randomBytes(12);
    const cifrario = createCipheriv("aes-256-gcm", this.chiave, iv);
    const dati = Buffer.concat([cifrario.update(testo, "utf8"), cifrario.final()]);
    return [iv, cifrario.getAuthTag(), dati].map((parte) => parte.toString("base64url")).join(".");
  }

  decifra(cifrato: string): string {
    const [iv, etichetta, dati] = cifrato.split(".").map((parte) => Buffer.from(parte, "base64url"));
    const decifrario = createDecipheriv("aes-256-gcm", this.chiave, iv);
    decifrario.setAuthTag(etichetta);
    return Buffer.concat([decifrario.update(dati), decifrario.final()]).toString("utf8");
  }
}
