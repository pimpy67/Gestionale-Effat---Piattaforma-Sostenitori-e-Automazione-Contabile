import { Injectable, Logger } from "@nestjs/common";
import { Orologio } from "../../../comune/orologio/orologio";
import { type DestinatarioEmail, InvioEmail } from "../../notifiche/applicazione/invio-email";
import { RepositoryPreferenze } from "../../notifiche/dati/repository-preferenze";
import { RepositoryCarrello } from "../../richieste/dati/repository-carrello";
import { ImpostazioniDonazioni } from "./impostazioni-donazioni";
import { preferitoSostenuto } from "./modelli-email";

// Chi ha una richiesta nei preferiti riceve un avviso quando la sostiene un'altra persona (FR-SOS-02).
@Injectable()
export class AvvisiPreferiti {
  private readonly logger = new Logger("Preferiti");

  constructor(
    private readonly carrello: RepositoryCarrello,
    private readonly preferenze: RepositoryPreferenze,
    private readonly email: InvioEmail,
    private readonly impostazioni: ImpostazioniDonazioni,
    private readonly orologio: Orologio,
  ) {}

  // Il pagamento è già registrato: se un avviso non parte, chi ha donato non se ne deve accorgere.
  async sostenute(richiesteId: (string | null)[], sostenitoreId: string): Promise<void> {
    const ids = richiesteId.filter((id) => id !== null);
    if (!ids.length) return;
    try {
      // Una sola email a persona, anche se le richieste salvate sono più di una.
      const persone = new Map<string, { nome: string; indirizzo: string; destinatario: DestinatarioEmail; titoli: string[] }>();
      for (const { utente, ospite, richiesta } of await this.carrello.chiHaSalvato(ids, sostenitoreId, this.orologio.adesso())) {
        const chi = utente ?? ospite!;
        const persona = persone.get(chi.id) ?? { nome: utente?.nome ?? "", indirizzo: chi.email!, destinatario: utente ? { utenteId: chi.id } : { ospiteId: chi.id }, titoli: [] };
        persona.titoli.push(richiesta!.titolo);
        persone.set(chi.id, persona);
      }
      for (const { nome, titoli, ...a } of persone.values()) {
        if ("utenteId" in a.destinatario && !(await this.preferenze.accetta(a.destinatario.utenteId, "novita"))) continue; // FR-COM-01
        await this.email.invia({ ...a, ...preferitoSostenuto(nome, titoli, `${this.impostazioni.urlApp}/vetrina`) });
      }
    } catch (errore) {
      this.logger.error(`Avvisi dei preferiti non inviati: ${(errore as Error).message}`);
    }
  }
}
