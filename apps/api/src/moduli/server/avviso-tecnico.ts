import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { InvioEmail, Postino } from "../notifiche/applicazione/invio-email";
import { email, type Modello } from "../notifiche/dominio/modelli";
import { RepositoryRichieste } from "../richieste/dati/repository-richieste";

// Gli avvisi sul funzionamento del server, agli amministratori e allo sviluppatore (cap. 13.3 e 15).
@Injectable()
export class AvvisoTecnico {
  constructor(
    private readonly repository: RepositoryRichieste,
    private readonly email: InvioEmail,
    private readonly postino: Postino,
    private readonly config: ConfigService,
  ) {}

  async manda(modello: Modello, valori: Record<string, string>): Promise<void> {
    const amministratori = await this.repository.amministratori();
    for (const a of amministratori) {
      await this.email.invia({ indirizzo: a.email, destinatario: { utenteId: a.id }, ...email(modello, { nome: a.nome, ...valori }) });
    }
    // Lo sviluppatore può non avere un account: la sua email parte senza passare dal registro.
    const sviluppatore = this.config.get<string>("EMAIL_SVILUPPATORE");
    if (sviluppatore && !amministratori.some((a) => a.email.toLowerCase() === sviluppatore.toLowerCase())) {
      await this.postino.consegna({ indirizzo: sviluppatore, ...email(modello, { nome: "sviluppatore", ...valori }) });
    }
  }
}
