import { Injectable, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { EmailDaInviare, Postino } from "../applicazione/invio-email";

// Postino di sviluppo (cap. 13.5): invece di spedire, scrive l'email nel log dell'API.
// In produzione non scrive mai il testo, che contiene i link monouso, e segnala l'errore:
// così nel registro l'email non risulta inviata.
@Injectable()
export class PostinoLog extends Postino {
  private readonly logger = new Logger("Postino");
  private readonly produzione: boolean;

  constructor(config: ConfigService) {
    super();
    this.produzione = config.get("NODE_ENV") === "production";
  }

  async consegna(email: EmailDaInviare): Promise<void> {
    if (this.produzione) {
      throw new Error("Invio delle email non configurato: manca BREVO_CHIAVE_API.");
    }
    this.logger.log(`\nA: ${email.indirizzo}\nOggetto: ${email.oggetto}\n\n${email.testo}\n`);
  }
}
