import { Injectable, Logger, OnModuleDestroy } from "@nestjs/common";
import { RepositoryEmail } from "../dati/repository-email";
import { EmailDaInviare, InvioEmail, Postino } from "./invio-email";

// Registra ogni email in email_inviata e la consegna al postino in sottofondo. Chi ha fatto la
// richiesta non aspetta il fornitore, e il tempo di risposta non rivela se un'email è registrata
// (SOS-01 AC-05). Un errore di consegna non fa fallire l'operazione (cap. 13.3): resta "errore"
// nel registro. Mancano ancora la coda e i nuovi tentativi dopo 1, 5 e 30 minuti (pg-boss nel worker).
@Injectable()
export class ServizioEmail extends InvioEmail implements OnModuleDestroy {
  private readonly logger = new Logger("Email");
  private readonly inCorso = new Set<Promise<void>>();

  constructor(
    private readonly repository: RepositoryEmail,
    private readonly postino: Postino,
  ) {
    super();
  }

  async invia(email: EmailDaInviare): Promise<void> {
    const id = await this.repository.registra(email);
    const consegna = this.consegna(id, email).finally(() => this.inCorso.delete(consegna));
    this.inCorso.add(consegna);
  }

  // Allo spegnimento (per esempio a ogni rilascio) si finiscono le consegne già partite.
  async onModuleDestroy(): Promise<void> {
    await Promise.all(this.inCorso);
  }

  private async consegna(id: string, email: EmailDaInviare): Promise<void> {
    try {
      await this.postino.consegna(email);
    } catch (errore) {
      this.logger.error(`Consegna non riuscita dell'email ${id} (${email.modello})`, errore instanceof Error ? errore.stack : undefined);
      await this.registraEsito(id, () => this.repository.segnaErrore(id));
      return;
    }
    await this.registraEsito(id, () => this.repository.segnaInviata(id));
  }

  // In sottofondo nessuno raccoglie l'errore: se il database non risponde, resta almeno nel log.
  private async registraEsito(id: string, scrivi: () => Promise<void>): Promise<void> {
    try {
      await scrivi();
    } catch (errore) {
      this.logger.error(`Esito dell'email ${id} non registrato`, errore instanceof Error ? errore.stack : undefined);
    }
  }
}
