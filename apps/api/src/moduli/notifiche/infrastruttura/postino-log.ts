import { Injectable, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { EmailDaInviare, Postino } from "../applicazione/invio-email";

// Postino di sviluppo (cap. 13.5): invece di spedire, scrive l'email nel log dell'API.
// In produzione non scrive mai il testo, che contiene i link monouso: solo modello e destinatario.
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
      this.logger.warn(`Email "${email.modello}" non spedita: invio con Brevo non ancora configurato.`);
      return;
    }
    this.logger.log(`\nA: ${email.indirizzo}\nOggetto: ${email.oggetto}\n\n${email.testo}\n`);
  }
}
