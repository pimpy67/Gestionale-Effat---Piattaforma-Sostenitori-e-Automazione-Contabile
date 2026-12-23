import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";

// Cifratura dei segreti salvati nel database (AES-256-GCM): il segreto TOTP e i testi delle email
// in coda. Senza la chiave del server, chi legge il database o un backup non può usarli.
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
