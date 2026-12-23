import { Injectable, Logger } from "@nestjs/common";
import { CodaLavori } from "../../../comune/coda/coda-lavori";
import { CifraturaSegreti } from "../../../comune/sicurezza/cifratura-segreti";
import { CODA_EMAIL, RepositoryEmail, type EmailInCoda } from "../dati/repository-email";
import { EmailDaInviare, Postino } from "./invio-email";

// Se la consegna fallisce si riprova dopo 1, 5 e 30 minuti (cap. 13.3).
export const ATTESE_IN_MINUTI = [1, 5, 30];

// Consegna le email in coda. Finiti i tentativi, l'email resta in "errore" e nasce una
// segnalazione per l'amministratore (FR-RING-01).
@Injectable()
export class LavoroEmail {
  private readonly logger = new Logger("Email");

  constructor(
    private readonly coda: CodaLavori,
    private readonly repository: RepositoryEmail,
    private readonly postino: Postino,
    private readonly cifratura: CifraturaSegreti,
  ) {}

  async avvia(): Promise<void> {
    await this.coda.esegui<EmailInCoda>(CODA_EMAIL, (lavoro) => this.consegna(lavoro));
  }

  async consegna(lavoro: EmailInCoda): Promise<void> {
    // Un lavoro interrotto da un guasto può ripartire: se l'email è già andata non si rispedisce.
    if (!(await this.repository.daConsegnare(lavoro.id))) return;
    try {
      const email = JSON.parse(this.cifratura.decifra(lavoro.cifrata)) as EmailDaInviare;
      await this.postino.consegna(email);
    } catch (errore) {
      await this.nonConsegnata(lavoro, errore);
      return;
    }
    try {
      await this.repository.segnaInviata(lavoro.id);
    } catch (errore) {
      // Non si rilancia: il lavoro ripartirebbe e la persona riceverebbe l'email due volte.
      this.logger.error(`Email ${lavoro.id} consegnata, ma non segnata nel registro`, traccia(errore));
    }
  }

  private async nonConsegnata(lavoro: EmailInCoda, errore: unknown): Promise<void> {
    const attesa = ATTESE_IN_MINUTI[lavoro.tentativo - 1];
    const seguito = attesa ? `nuovo tentativo tra ${attesa} min` : "tentativi finiti";
    this.logger.error(`Email ${lavoro.id} non consegnata al tentativo ${lavoro.tentativo}: ${seguito}`, traccia(errore));
    if (attesa) await this.repository.rimettiInCoda({ ...lavoro, tentativo: lavoro.tentativo + 1 }, attesa * 60);
    else await this.repository.segnaErrore(lavoro.id, lavoro.tentativo);
  }
}

function traccia(errore: unknown): string | undefined {
  return errore instanceof Error ? errore.stack : undefined;
}
