import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

// Codice a tempo della verifica in due passaggi (TOTP, RFC 6238), compatibile con
// Google Authenticator, Microsoft Authenticator e simili: 6 cifre, ogni 30 secondi, HMAC-SHA1.
// Scritto qui in poche righe invece di aggiungere una dipendenza; i vettori di prova
// dell'RFC sono nei test.

const ALFABETO = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
export const PERIODO_SECONDI = 30;
export const CIFRE = 6;

export function codificaBase32(dati: Buffer): string {
  let bit = 0;
  let valore = 0;
  let risultato = "";
  for (const byte of dati) {
    valore = (valore << 8) | byte;
    bit += 8;
    while (bit >= 5) {
      risultato += ALFABETO[(valore >>> (bit - 5)) & 31];
      bit -= 5;
    }
  }
  if (bit > 0) risultato += ALFABETO[(valore << (5 - bit)) & 31];
  return risultato;
}

export function decodificaBase32(testo: string): Buffer {
  const pulito = testo.replace(/=+$/, "").replace(/\s+/g, "").toUpperCase();
  let bit = 0;
  let valore = 0;
  const byte: number[] = [];
  for (const carattere of pulito) {
    const indice = ALFABETO.indexOf(carattere);
    if (indice < 0) throw new Error("Segreto base32 non valido");
    valore = (valore << 5) | indice;
    bit += 5;
    if (bit >= 8) {
      byte.push((valore >>> (bit - 8)) & 255);
      bit -= 8;
    }
  }
  return Buffer.from(byte);
}

// 20 byte casuali, come raccomanda l'RFC 4226 per HMAC-SHA1.
export function generaSegretoTotp(): string {
  return codificaBase32(randomBytes(20));
}

export function codiceHotp(segreto: Buffer, contatore: number, cifre = CIFRE): string {
  const messaggio = Buffer.alloc(8);
  messaggio.writeBigUInt64BE(BigInt(contatore));
  const hmac = createHmac("sha1", segreto).update(messaggio).digest();
  const scostamento = hmac[hmac.length - 1] & 0x0f;
  const numero = hmac.readUInt32BE(scostamento) & 0x7fffffff;
  return String(numero % 10 ** cifre).padStart(cifre, "0");
}

export function codiceTotp(segretoBase32: string, istante: Date, cifre = CIFRE): string {
  return codiceHotp(decodificaBase32(segretoBase32), Math.floor(istante.getTime() / 1000 / PERIODO_SECONDI), cifre);
}

// Accetta anche il codice del periodo prima e di quello dopo, per gli orologi un po' sfasati.
export function verificaTotp(segretoBase32: string, codice: string, istante: Date, tolleranza = 1): boolean {
  if (!/^\d{6}$/.test(codice)) return false;
  const segreto = decodificaBase32(segretoBase32);
  const passo = Math.floor(istante.getTime() / 1000 / PERIODO_SECONDI);
  const atteso = Buffer.from(codice);
  for (let delta = -tolleranza; delta <= tolleranza; delta++) {
    if (timingSafeEqual(Buffer.from(codiceHotp(segreto, passo + delta)), atteso)) return true;
  }
  return false;
}

// Indirizzo da mostrare come QR code nell'app di autenticazione.
export function indirizzoOtpauth(segretoBase32: string, email: string): string {
  const emittente = "Effatà";
  const etichetta = encodeURIComponent(`${emittente}:${email}`);
  const parametri = new URLSearchParams({ secret: segretoBase32, issuer: emittente, algorithm: "SHA1", digits: String(CIFRE), period: String(PERIODO_SECONDI) });
  return `otpauth://totp/${etichetta}?${parametri.toString()}`;
}
