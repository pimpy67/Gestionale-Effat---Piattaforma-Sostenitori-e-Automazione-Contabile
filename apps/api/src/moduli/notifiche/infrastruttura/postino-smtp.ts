import { Injectable, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { createTransport, type Transporter } from "nodemailer";
import { EmailDaInviare, Postino } from "../applicazione/invio-email";

// Postino che spedisce via SMTP. In sviluppo l'SMTP è Mailpit (cap. 14.4): le email non escono
// dal computer e si leggono su http://localhost:8025. Il mittente si sceglie con EMAIL_MITTENTE.
@Injectable()
export class PostinoSmtp extends Postino {
  private readonly logger = new Logger("Postino");
  private readonly trasporto: Transporter;
  private readonly mittente: string;

  constructor(config: ConfigService) {
    super();
    this.trasporto = createTransport({
      host: config.getOrThrow<string>("SMTP_HOST"),
      port: Number(config.get("SMTP_PORT") ?? 1025),
      secure: false,
    });
    this.mittente = config.get<string>("EMAIL_MITTENTE") ?? "Effatà <noreply@effata.localhost>";
  }

  async consegna(email: EmailDaInviare): Promise<void> {
    await this.trasporto.sendMail({
      from: this.mittente,
      to: email.indirizzo,
      subject: email.oggetto,
      text: email.testo,
    });
    this.logger.log(`Email "${email.modello}" consegnata all'SMTP.`);
  }
}
