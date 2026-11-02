import { createHash } from "node:crypto";
import { Injectable, Logger } from "@nestjs/common";
import { ElencoPasswordViolate } from "../applicazione/porte";

// Le password più comuni, usate se il servizio esterno non risponde.
const PIU_COMUNI = new Set([
  "123456789012",
  "1234567890123",
  "password1234",
  "passwordpassword",
  "qwertyuiop12",
  "qwertyuiopasdfgh",
  "iloveyou1234",
  "111111111111",
  "000000000000",
  "abcdefghijkl",
  "effataitalia",
  "effata123456",
]);

// Have I Been Pwned, con l'anonimato a k: al servizio arrivano solo i primi 5 caratteri
// dell'impronta SHA-1, mai la password né l'impronta intera. Gratuito e senza chiave.
// Se non risponde entro 3 secondi la registrazione non si blocca: resta il controllo locale.
@Injectable()
export class PasswordViolateHibp extends ElencoPasswordViolate {
  private readonly logger = new Logger("PasswordViolate");

  async contiene(password: string): Promise<boolean> {
    if (PIU_COMUNI.has(password.toLowerCase())) return true;

    const sha1 = createHash("sha1").update(password).digest("hex").toUpperCase();
    const prefisso = sha1.slice(0, 5);
    const resto = sha1.slice(5);
    try {
      const risposta = await fetch(`https://api.pwnedpasswords.com/range/${prefisso}`, {
        headers: { "Add-Padding": "true", "User-Agent": "gestionale-effata" },
        signal: AbortSignal.timeout(3000),
      });
      if (!risposta.ok) throw new Error(`stato ${risposta.status}`);
      const righe = (await risposta.text()).split("\n");
      return righe.some((riga) => {
        const [suffisso, conteggio] = riga.trim().split(":");
        return suffisso === resto && Number(conteggio) > 0;
      });
    } catch (errore) {
      this.logger.warn(`Controllo delle password violate non disponibile: ${errore instanceof Error ? errore.message : errore}`);
      return false;
    }
  }
}
