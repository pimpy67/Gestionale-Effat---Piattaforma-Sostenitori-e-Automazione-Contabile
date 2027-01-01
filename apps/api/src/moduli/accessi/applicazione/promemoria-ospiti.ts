import { Injectable, Logger } from "@nestjs/common";
import { CodaLavori } from "../../../comune/coda/coda-lavori";
import { dopo, GIORNO, Orologio } from "../../../comune/orologio/orologio";
import { RepositoryImpostazioni } from "../../impostazioni/dati/repository-impostazioni";
import { InvioEmail } from "../../notifiche/applicazione/invio-email";
import { RepositoryOspiti } from "../dati/repository-ospiti";
import { ImpostazioniAccessi } from "./impostazioni-accessi";
import * as modelli from "./modelli-email";

const OGNI_ORA_DI_GIORNO = "0 9-20 * * *"; // ora italiana: mai un'email di notte

// Al 5° giorno l'ospite riceve un promemoria: tra poco l'accesso scade (SOS-01 AC-07, FR-REG-05).
@Injectable()
export class PromemoriaOspiti {
  private readonly logger = new Logger("Ospiti");

  constructor(
    private readonly coda: CodaLavori,
    private readonly ospiti: RepositoryOspiti,
    private readonly email: InvioEmail,
    private readonly impostazioni: ImpostazioniAccessi,
    private readonly orologio: Orologio,
    private readonly regole: RepositoryImpostazioni,
  ) {}

  async avvia(): Promise<void> {
    await this.coda.pianifica("promemoria-ospiti", OGNI_ORA_DI_GIORNO, () => this.manda());
  }

  // Un promemoria solo per ogni periodo di accesso. Se il lavoro si interrompe, il giro dopo riprende da chi manca.
  async manda(): Promise<number> {
    const adesso = this.orologio.adesso();
    const { ospiteDurata, ospitePromemoria } = await this.regole.leggi();
    const anticipo = (ospiteDurata - ospitePromemoria) * GIORNO;
    if (anticipo <= 0) return 0; // accesso più corto del promemoria
    const inScadenza = await this.ospiti.daAvvisare(adesso, dopo(adesso, anticipo), dopo(adesso, -anticipo), modelli.MODELLO_PROMEMORIA_OSPITE);
    for (const ospite of inScadenza) {
      const testo = modelli.promemoriaOspite(ospite.scade_il, this.impostazioni.urlApp);
      await this.email.invia({ indirizzo: ospite.email!, destinatario: { ospiteId: ospite.id }, ...testo });
    }
    if (inScadenza.length > 0) this.logger.log(`Promemoria agli ospiti: ${inScadenza.length}.`);
    return inScadenza.length;
  }
}
