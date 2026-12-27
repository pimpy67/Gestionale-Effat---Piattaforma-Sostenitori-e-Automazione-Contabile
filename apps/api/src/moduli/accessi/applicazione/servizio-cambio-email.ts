import { BadRequestException, ConflictException, Injectable, UnauthorizedException } from "@nestjs/common";
import { ErroreValidazione } from "../../../comune/errori/errore-validazione";
import { dopo, Orologio } from "../../../comune/orologio/orologio";
import { InvioEmail } from "../../notifiche/applicazione/invio-email";
import { RepositoryTokenMonouso } from "../dati/repository-sessioni";
import { RepositoryUtenti } from "../dati/repository-utenti";
import { DURATA_CONFERMA_EMAIL, ImpostazioniAccessi } from "./impostazioni-accessi";
import * as modelli from "./modelli-email";
import { CifraturaPassword } from "./porte";
import { generaToken, impronta, normalizzaEmail } from "./segreti";

// Cambio dell'email (FR-SEC-02, SOS-09 AC-02): link sulla nuova e avviso alla vecchia. Fino alla conferma vale la vecchia.
@Injectable()
export class ServizioCambioEmail {
  constructor(
    private readonly utenti: RepositoryUtenti,
    private readonly token: RepositoryTokenMonouso,
    private readonly cifratura: CifraturaPassword,
    private readonly email: InvioEmail,
    private readonly orologio: Orologio,
    private readonly impostazioni: ImpostazioniAccessi,
  ) {}

  async richiedi(utenteId: string, emailInserita: string, password: string): Promise<void> {
    const utente = await this.utenti.trovaPerId(utenteId);
    if (!utente || utente.stato !== "attivo") throw new UnauthorizedException("Devi accedere per continuare.");
    // Chi trova un telefono sbloccato non può portarsi via l'account.
    if (!(await this.cifratura.verifica(utente.hash_password, password))) {
      throw new ErroreValidazione([{ campo: "password", messaggio: "La password non è corretta." }]);
    }
    const nuova = normalizzaEmail(emailInserita);
    if (nuova === utente.email) throw new ErroreValidazione([{ campo: "email", messaggio: "È già la tua email." }]);

    const adesso = this.orologio.adesso();
    const titolare = await this.utenti.trovaPerEmail(nuova);
    if (titolare) {
      // La risposta non dice che l'indirizzo è già registrato: lo sa solo il titolare (FR-SEC-01).
      const testo = modelli.registrazioneGiaPresente(titolare.nome, `${this.impostazioni.urlApp}/accesso`, `${this.impostazioni.urlApp}/password-dimenticata`);
      await this.email.invia({ indirizzo: titolare.email, destinatario: { utenteId: titolare.id }, ...testo });
    } else {
      const token = generaToken();
      await this.token.crea({ utenteId }, "cambio_email", impronta(token), dopo(adesso, DURATA_CONFERMA_EMAIL), adesso, nuova);
      await this.email.invia({ indirizzo: nuova, destinatario: { utenteId }, ...modelli.confermaNuovaEmail(utente.nome, this.impostazioni.link("conferma-nuova-email", token)) });
    }
    await this.email.invia({ indirizzo: utente.email, destinatario: { utenteId }, ...modelli.avvisoCambioEmail(utente.nome, nuova, `${this.impostazioni.urlApp}/profilo`) });
  }

  async conferma(token: string): Promise<void> {
    const adesso = this.orologio.adesso();
    const usato = await this.token.consuma(impronta(token), "cambio_email", adesso);
    const utente = usato?.utente_id ? await this.utenti.trovaPerId(usato.utente_id) : null;
    if (!usato?.nuova_email || !utente || utente.stato !== "attivo") throw new BadRequestException("Il link non è valido o è scaduto: chiedi di nuovo il cambio dal tuo profilo.");
    if (!(await this.utenti.cambiaEmail(utente.id, usato.nuova_email, adesso))) {
      throw new ConflictException("Questa email non si può usare: scrivi all'associazione.");
    }
  }
}
