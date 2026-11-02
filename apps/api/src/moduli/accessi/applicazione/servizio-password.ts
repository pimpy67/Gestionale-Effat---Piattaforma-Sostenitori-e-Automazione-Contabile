import { BadRequestException, Injectable, UnauthorizedException } from "@nestjs/common";
import { ErroreValidazione } from "../../../comune/errori/errore-validazione";
import { dopo, Orologio } from "../../../comune/orologio/orologio";
import { InvioEmail } from "../../notifiche/applicazione/invio-email";
import { RepositoryTokenMonouso } from "../dati/repository-sessioni";
import { RepositoryUtenti } from "../dati/repository-utenti";
import { DURATA_RECUPERO_PASSWORD, ImpostazioniAccessi, LUNGHEZZA_MASSIMA_PASSWORD, LUNGHEZZA_MINIMA_PASSWORD } from "./impostazioni-accessi";
import { recuperoPassword } from "./modelli-email";
import { CifraturaPassword, ElencoPasswordViolate } from "./porte";
import { generaToken, impronta, normalizzaEmail } from "./segreti";
import { ServizioSessioni, SessioneAperta } from "./servizio-sessioni";

// Regole sulla password (FR-SEC-01): almeno 12 caratteri, mai una password violata,
// recupero con link a scadenza e monouso, nessun messaggio che riveli se un'email è registrata.
@Injectable()
export class ServizioPassword {
  constructor(
    private readonly cifratura: CifraturaPassword,
    private readonly violate: ElencoPasswordViolate,
    private readonly utenti: RepositoryUtenti,
    private readonly token: RepositoryTokenMonouso,
    private readonly sessioni: ServizioSessioni,
    private readonly email: InvioEmail,
    private readonly orologio: Orologio,
    private readonly impostazioni: ImpostazioniAccessi,
  ) {}

  // Controlla la password scelta e ne restituisce l'hash Argon2id.
  async preparaHash(password: string, campo = "password"): Promise<string> {
    if (password.length < LUNGHEZZA_MINIMA_PASSWORD || password.length > LUNGHEZZA_MASSIMA_PASSWORD) {
      throw new ErroreValidazione([
        { campo, messaggio: `La password deve avere da ${LUNGHEZZA_MINIMA_PASSWORD} a ${LUNGHEZZA_MASSIMA_PASSWORD} caratteri.` },
      ]);
    }
    if (await this.violate.contiene(password)) {
      throw new ErroreValidazione([
        { campo, messaggio: "Questa password compare negli elenchi di password rubate da altri siti: scegline un'altra." },
      ]);
    }
    return this.cifratura.calcola(password);
  }

  // Sempre la stessa risposta: il link parte solo se l'email è registrata.
  async richiediRecupero(emailInserita: string): Promise<void> {
    const utente = await this.utenti.trovaPerEmail(normalizzaEmail(emailInserita));
    if (!utente || utente.stato !== "attivo") return;
    const adesso = this.orologio.adesso();
    const token = generaToken();
    await this.token.crea({ utenteId: utente.id }, "recupero_password", impronta(token), dopo(adesso, DURATA_RECUPERO_PASSWORD), adesso);
    const testo = recuperoPassword(utente.nome, this.impostazioni.link("nuova-password", token));
    await this.email.invia({ indirizzo: utente.email, destinatario: { utenteId: utente.id }, ...testo });
  }

  // Nuova password dal link: le sessioni aperte si chiudono e il blocco temporaneo si toglie.
  async reimposta(token: string, nuovaPassword: string): Promise<void> {
    const hash = await this.preparaHash(nuovaPassword);
    const adesso = this.orologio.adesso();
    const usato = await this.token.consuma(impronta(token), "recupero_password", adesso);
    if (!usato?.utente_id) throw new BadRequestException("Il link non è valido o è scaduto: chiedine uno nuovo.");
    await this.utenti.impostaPassword(usato.utente_id, hash, adesso);
    await this.sessioni.chiudiTutte({ utenteId: usato.utente_id });
  }

  // Cambio dal profilo: serve la password attuale; tutte le sessioni si chiudono e ne resta aperta una nuova.
  async cambia(utenteId: string, passwordAttuale: string, nuovaPassword: string): Promise<SessioneAperta> {
    const utente = await this.utenti.trovaPerId(utenteId);
    if (!utente || utente.stato !== "attivo") throw new UnauthorizedException("Devi accedere per continuare.");
    if (!(await this.cifratura.verifica(utente.hash_password, passwordAttuale))) {
      throw new ErroreValidazione([{ campo: "passwordAttuale", messaggio: "La password attuale non è corretta." }]);
    }
    const hash = await this.preparaHash(nuovaPassword, "nuovaPassword");
    const adesso = this.orologio.adesso();
    await this.utenti.impostaPassword(utente.id, hash, adesso);
    await this.sessioni.chiudiTutte({ utenteId: utente.id });
    return this.sessioni.apriPerUtente(utente);
  }
}
