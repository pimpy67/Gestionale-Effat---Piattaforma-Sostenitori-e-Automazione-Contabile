import { ConflictException, ForbiddenException, Injectable, UnauthorizedException, UnprocessableEntityException } from "@nestjs/common";
import { dopo, Orologio } from "../../../comune/orologio/orologio";
import { AZIONI_VOLONTARIO } from "../../../comune/sicurezza/identita";
import { DURATA_CODICE_TELEGRAM } from "../../accessi/applicazione/impostazioni-accessi";
import { generaToken, impronta } from "../../accessi/applicazione/segreti";
import { RepositoryTokenMonouso } from "../../accessi/dati/repository-sessioni";
import { RepositoryCollegamenti } from "../dati/repository-collegamenti";
import { generaCodice, normalizzaCodice } from "../dominio/invii";

const NON_COLLEGATO = "Il tuo account Telegram non è collegato al gestionale, o il tuo account non è attivo. Rivolgiti all'amministratore.";

export interface VolontarioBot {
  id: string;
  nome: string;
  cognome: string;
  amministratore: boolean;
  permessi: string[];
}

// Chi sta parlando: il token dice che è il bot, l'identificativo Telegram dice quale volontario (FR-BOT-02).
@Injectable()
export class ServizioCollegamenti {
  constructor(
    private readonly repository: RepositoryCollegamenti,
    private readonly codici: RepositoryTokenMonouso,
    private readonly orologio: Orologio,
  ) {}

  async verificaToken(token: string | undefined): Promise<void> {
    const attuale = await this.repository.token();
    if (!token || !attuale || impronta(token) !== attuale.impronta) throw new UnauthorizedException("Il token del bot non è valido.");
  }

  statoToken() {
    return this.repository.token();
  }

  // Il token si vede una volta sola. Quello di prima smette subito di funzionare (cap. 13.1, in caso di furto).
  async rigeneraToken(autoreId: string): Promise<string> {
    const token = generaToken();
    await this.repository.salvaToken(impronta(token), autoreId);
    return token;
  }

  async volontario(telegramId: string): Promise<VolontarioBot> {
    const utente = await this.repository.volontario(telegramId);
    if (!utente) throw new ForbiddenException(NON_COLLEGATO);
    const amministratore = utente.ruoli.some((r) => r.ruolo === "amministratore");
    return { id: utente.id, nome: utente.nome, cognome: utente.cognome, amministratore, permessi: amministratore ? [...AZIONI_VOLONTARIO] : utente.permessi.map((p) => p.azione).sort() };
  }

  async creaCodice(utenteId: string): Promise<{ codice: string; scadeIl: Date }> {
    const adesso = this.orologio.adesso();
    const [codice, scadeIl] = [generaCodice(), dopo(adesso, DURATA_CODICE_TELEGRAM)];
    await this.codici.crea({ utenteId }, "collega_telegram", impronta(codice), scadeIl, adesso);
    return { codice, scadeIl };
  }

  // Il volontario ha scritto "/collega CODICE" nel bot. Un account Telegram collegato prima viene sostituito.
  async collega(codice: string, telegramId: string): Promise<VolontarioBot> {
    const usato = await this.codici.consuma(impronta(normalizzaCodice(codice)), "collega_telegram", this.orologio.adesso());
    if (!usato?.utente_id) throw new UnprocessableEntityException("Il codice non è valido o è scaduto: creane uno nuovo dal tuo profilo nel gestionale.");
    if (!(await this.repository.collega(usato.utente_id, telegramId))) throw new ConflictException("Questo account Telegram è già collegato a un'altra persona.");
    return this.volontario(telegramId);
  }

  scollega(utenteId: string, autoreId: string): Promise<boolean> {
    return this.repository.scollega(utenteId, autoreId);
  }
}
