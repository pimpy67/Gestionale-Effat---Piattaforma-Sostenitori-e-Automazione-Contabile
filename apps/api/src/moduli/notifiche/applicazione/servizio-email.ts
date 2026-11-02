import { Injectable, Logger } from "@nestjs/common";
import { RepositoryEmail } from "../dati/repository-email";
import { EmailDaInviare, InvioEmail, Postino } from "./invio-email";

// Registra ogni email in email_inviata e la consegna al postino.
// Un errore di consegna non fa fallire l'operazione che l'ha generata (cap. 13.3): resta "errore"
// nel registro. La coda con i nuovi tentativi (pg-boss nel worker) arriva con Brevo, in M3.
@Injectable()
export class ServizioEmail extends InvioEmail {
  private readonly logger = new Logger("Email");

  constructor(
    private readonly repository: RepositoryEmail,
    private readonly postino: Postino,
  ) {
    super();
  }

  async invia(email: EmailDaInviare): Promise<void> {
    const id = await this.repository.registra(email);
    try {
      await this.postino.consegna(email);
      await this.repository.segnaInviata(id);
    } catch (errore) {
      this.logger.error(`Consegna non riuscita dell'email ${id} (${email.modello})`, errore instanceof Error ? errore.stack : undefined);
      await this.repository.segnaErrore(id);
    }
  }
}
