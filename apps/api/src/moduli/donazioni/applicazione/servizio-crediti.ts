import { ConflictException, ForbiddenException, Injectable, Logger, NotFoundException } from "@nestjs/common";
import { emailDi } from "../dati/repository-sostenitori";
import type { StatoCredito } from "@prisma/client";
import { CodaLavori } from "../../../comune/coda/coda-lavori";
import { Orologio } from "../../../comune/orologio/orologio";
import { InvioEmail } from "../../notifiche/applicazione/invio-email";
import { RepositoryPreferenze } from "../../notifiche/dati/repository-preferenze";
import { type Credito, RepositoryCrediti } from "../dati/repository-crediti";
import { avvisoCredito } from "../dominio/crediti";
import { AvvisiPreferiti } from "./avvisi-preferiti";
import { ImpostazioniDonazioni } from "./impostazioni-donazioni";
import * as modelli from "./modelli-email";
import { nomeDi } from "./servizio-donazioni";

// Il credito solidale (SOS-06, FR-CAR-02, FR-CAR-03).
@Injectable()
export class ServizioCrediti {
  private readonly logger = new Logger("Crediti");

  constructor(
    private readonly repository: RepositoryCrediti,
    private readonly email: InvioEmail,
    private readonly impostazioni: ImpostazioniDonazioni,
    private readonly orologio: Orologio,
    private readonly avvisi: AvvisiPreferiti,
    private readonly coda: CodaLavori,
    private readonly preferenze: RepositoryPreferenze,
  ) {}

  elenca(stato: StatoCredito | undefined, pagina: number, dimensione: number) {
    return this.repository.elenca(stato, pagina, dimensione);
  }

  async miei(utenteId: string) {
    const crediti = await this.repository.diUtente(utenteId);
    return Promise.all(crediti.map(async (credito) => ({ credito, compatibili: this.utilizzabile(credito) ? await this.repository.compatibili(credito) : [] })));
  }

  async usa(id: string, codice: string, utenteId: string): Promise<void> {
    const credito = await this.repository.trova(id);
    if (!credito) throw new NotFoundException("Credito non trovato.");
    if (credito.donazione.sostenitore.utente_id !== utenteId) throw new ForbiddenException("Questo credito non è tuo.");
    const esito = await this.repository.usa(credito, codice, utenteId, this.orologio.adesso());
    if (esito === "non_trovata") throw new NotFoundException("Richiesta non trovata.");
    if (esito === "non_attivo") throw new ConflictException("Questo credito è già stato usato o è scaduto.");
    if (esito === "non_compatibile") throw new ConflictException("Il credito vale solo per una richiesta dello stesso tipo e dello stesso importo.");
    if (esito === "gia_sostenuta") throw new ConflictException("Questa richiesta è già stata sostenuta: scegline un'altra.");
    await this.manda(credito, modelli.creditoUsato(nomeDi(credito.donazione), credito.importo_centesimi, `${credito.categoria.nome} ${codice}`, `${this.impostazioni.urlApp}/area-riservata`));
    await this.avvisi.sostenute([esito.richiestaId], credito.donazione.sostenitore_id);
  }

  async avvia(): Promise<void> {
    await this.coda.pianifica("crediti-solidali", "0 11 * * *", () => this.controlla());
  }

  // Ogni giorno: fa scadere i crediti finiti e manda gli avvisi dovuti.
  async controlla(): Promise<void> {
    const adesso = this.orologio.adesso();
    let [avvisi, scaduti] = [0, 0];
    for (const credito of await this.repository.attivi()) {
      const nome = nomeDi(credito.donazione);
      if (credito.scade_il <= adesso) {
        if (!(await this.repository.scadi(credito, adesso))) continue;
        await this.manda(credito, modelli.creditoScaduto(nome, credito.importo_centesimi));
        scaduti++;
        continue;
      }
      const avviso = avvisoCredito({ creatoIl: credito.creato_il, scadeIl: credito.scade_il, ultimoAvvisoIl: credito.ultimo_avviso_il }, adesso);
      if (!avviso) continue;
      // L'avviso della scadenza parte sempre: chi non lo riceve perde il credito (FR-COM-01).
      if (avviso === "settimanale" && !(await this.preferenze.accetta(credito.donazione.sostenitore.utente_id, "promemoria"))) continue;
      if (!(await this.repository.segnaAvviso(credito, adesso))) continue;
      const compatibili = (await this.repository.compatibili(credito)).length;
      await this.manda(credito, modelli.creditoDisponibile(nome, credito.importo_centesimi, credito.categoria.nome, credito.scade_il, compatibili, avviso === "scadenza", `${this.impostazioni.urlApp}/crediti`));
      avvisi++;
    }
    if (avvisi + scaduti > 0) this.logger.log(`Avvisi: ${avvisi}. Crediti scaduti: ${scaduti}.`);
  }

  private utilizzabile = (credito: Credito) => credito.stato === "attivo" && credito.scade_il > this.orologio.adesso();

  private manda(credito: Credito, testo: { modello: string; oggetto: string; testo: string }): Promise<void> {
    return this.email.invia({ indirizzo: emailDi(credito.donazione.sostenitore), destinatario: { sostenitoreId: credito.donazione.sostenitore_id }, ...testo });
  }
}
