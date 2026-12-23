import { createHash, randomBytes } from "node:crypto";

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
