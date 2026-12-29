import { Injectable, Logger } from "@nestjs/common";
import { emailDi } from "../dati/repository-sostenitori";
import { CodaLavori } from "../../../comune/coda/coda-lavori";
import { dopo, GIORNO, Orologio } from "../../../comune/orologio/orologio";
import { RepositoryImpostazioni } from "../../impostazioni/dati/repository-impostazioni";
import { InvioEmail } from "../../notifiche/applicazione/invio-email";
import { type DonazioneConSostenitore, RepositoryDonazioni } from "../dati/repository-donazioni";
import { decadeIl, motivoDecadenza } from "../dominio/impegni";
import { ImpostazioniDonazioni } from "./impostazioni-donazioni";
import * as modelli from "./modelli-email";
import { nomeDi } from "./servizio-donazioni";

// Bonifici senza quietanza (SOS-05 AC-03): promemoria dopo 7 giorni, dopo 30 l'impegno decade, se le impostazioni non dicono altro.
@Injectable()
export class PromemoriaImpegni {
  private readonly logger = new Logger("Bonifici");

  constructor(
    private readonly coda: CodaLavori,
    private readonly repository: RepositoryDonazioni,
    private readonly email: InvioEmail,
    private readonly impostazioni: ImpostazioniDonazioni,
    private readonly regole: RepositoryImpostazioni,
    private readonly orologio: Orologio,
  ) {}

  async avvia(): Promise<void> {
    await this.coda.pianifica("promemoria-impegni", "0 10 * * *", () => this.controlla());
  }

  async controlla(): Promise<{ promemoria: number; decaduti: number }> {
    const adesso = this.orologio.adesso();
    const { bonificoPromemoria, bonificoDecadenza } = await this.regole.leggi();
    let [promemoria, decaduti] = [0, 0];
    for (const d of await this.repository.daFarDecadere(dopo(adesso, -bonificoDecadenza * GIORNO))) {
      if (!(await this.repository.chiudiImpegno(d, motivoDecadenza(bonificoDecadenza)))) continue;
      await this.manda(d, modelli.impegnoDecaduto(nomeDi(d), d.importo_centesimi, `${this.impostazioni.urlApp}/carrello`));
      decaduti++;
    }
    for (const d of await this.repository.daRicordare(dopo(adesso, -bonificoPromemoria * GIORNO))) {
      if (!(await this.repository.segnaPromemoria(d.id, adesso))) continue;
      await this.manda(d, modelli.promemoriaQuietanza(nomeDi(d), d.importo_centesimi, d.causale ?? "", decadeIl(d.creato_il, bonificoDecadenza), `${this.impostazioni.urlApp}/donazioni/${d.id}`));
      promemoria++;
    }
    if (promemoria + decaduti > 0) this.logger.log(`Promemoria: ${promemoria}. Impegni decaduti: ${decaduti}.`);
    return { promemoria, decaduti };
  }

  private manda(d: DonazioneConSostenitore, testo: modelli.TestoEmail): Promise<void> {
    return this.email.invia({ indirizzo: emailDi(d.sostenitore), destinatario: { sostenitoreId: d.sostenitore_id }, ...testo });
  }
}
