import { Injectable, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { CodaLavori } from "../../../comune/coda/coda-lavori";
import { RepositoryImpostazioni } from "../../impostazioni/dati/repository-impostazioni";
import { InvioEmail } from "../../notifiche/applicazione/invio-email";
import { email } from "../../notifiche/dominio/modelli";
import { RepositoryRichieste } from "../dati/repository-richieste";

const QUANTE = 20; // le altre si vedono nel gestionale

// Ogni mattina gli amministratori ricevono l'elenco delle bozze da approvare, se ce ne sono (AMM-01, FR-IMP-01).
@Injectable()
export class RiepilogoBozze {
  private readonly logger = new Logger("Bozze");

  constructor(
    private readonly coda: CodaLavori,
    private readonly repository: RepositoryRichieste,
    private readonly email: InvioEmail,
    private readonly impostazioni: RepositoryImpostazioni,
    private readonly config: ConfigService,
  ) {}

  async avvia(): Promise<void> {
    await this.coda.pianifica("riepilogo-bozze", "0 8 * * *", async () => void (await this.manda()));
  }

  // Nell'email solo il tipo di aiuto e il giorno: nomi e storie restano nel gestionale.
  async manda(): Promise<number> {
    if (!(await this.impostazioni.leggi()).emailBozze) return 0;
    const { totale, righe } = await this.repository.daApprovare(QUANTE);
    if (totale === 0) return 0;
    const bozze = righe.map((r) => `- ${r.categoria.nome}, del ${r.creato_il.toLocaleDateString("it-IT", { dateStyle: "long", timeZone: "Europe/Rome" })}`);
    if (totale > righe.length) bozze.push(`- e altre ${totale - righe.length}`);
    const link = `${String(this.config.getOrThrow("APP_URL")).replace(/\/+$/, "")}/amministrazione/richieste`;
    const amministratori = await this.repository.amministratori();
    for (const a of amministratori) {
      await this.email.invia({ indirizzo: a.email, destinatario: { utenteId: a.id }, ...email("bozze-da-approvare", { nome: a.nome, numero: String(totale), bozze: bozze.join("\n"), link }) });
    }
    this.logger.log(`Bozze da approvare: ${totale}. Email: ${amministratori.length}.`);
    return amministratori.length;
  }
}
