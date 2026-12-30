import {
  ConflictException,
  ForbiddenException,
  HttpException,
  HttpStatus,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { CifraturaSegreti } from "../../../comune/sicurezza/cifratura-segreti";
import { ErroreValidazione } from "../../../comune/errori/errore-validazione";
import { dopo, Orologio } from "../../../comune/orologio/orologio";
import { PUBBLICO_DUE_PASSAGGI } from "../../../comune/sicurezza/identita";
import { RepositoryUtenti, UtenteCompleto } from "../dati/repository-utenti";
import { DURATA_BLOCCO, DURATA_TOKEN_DUE_PASSAGGI, haRuoloProtetto, ImpostazioniAccessi, SOGLIA_TENTATIVI } from "./impostazioni-accessi";
import { CifraturaPassword } from "./porte";
import { normalizzaEmail } from "./segreti";
import { ServizioSessioni, SessioneAperta } from "./servizio-sessioni";
import { generaSegretoTotp, indirizzoOtpauth, verificaTotp } from "./totp";

// Esito del primo passaggio: entra subito, oppure deve inserire il codice a tempo, oppure
// (amministratore o volontario al primo accesso) deve prima attivare la verifica in due passaggi.
export type EsitoAccesso =
  | { passaggio: "completato"; sessione: SessioneAperta }
  | { passaggio: "codice" | "attivazione"; tokenVerifica: string };

export interface DatiAttivazione {
  segreto: string;
  indirizzoOtpauth: string;
}

interface ContenutoTokenVerifica {
  sub: string;
  fase: "codice" | "attivazione";
}

const CREDENZIALI_ERRATE = "Email o password non corretti.";
const TROPPI_TENTATIVI = "Troppi tentativi. Riprova tra 15 minuti oppure scegli una nuova password.";
const CODICE_ERRATO = "Il codice non è corretto o è scaduto: controlla l'app di autenticazione.";

export class TroppiTentativi extends HttpException {
  constructor() {
    super(TROPPI_TENTATIVI, HttpStatus.TOO_MANY_REQUESTS);
  }
}

// Accesso con email e password (Argon2id) e verifica in due passaggi (FR-SEC-01, cap. 13.1).
@Injectable()
export class ServizioAccessi {
  private readonly cifraturaSegreti: CifraturaSegreti;
  // Hash di una password qualsiasi: per un'email sconosciuta si fa comunque una verifica,
  // così il tempo di risposta non rivela se l'email è registrata.
  private hashFittizio?: Promise<string>;

  constructor(
    private readonly utenti: RepositoryUtenti,
    private readonly cifratura: CifraturaPassword,
    private readonly sessioni: ServizioSessioni,
    private readonly jwt: JwtService,
    private readonly orologio: Orologio,
    impostazioni: ImpostazioniAccessi,
  ) {
    this.cifraturaSegreti = new CifraturaSegreti(impostazioni.chiaveTotp);
  }

  async accedi(emailInserita: string, password: string): Promise<EsitoAccesso> {
    const adesso = this.orologio.adesso();
    const utente = await this.utenti.trovaPerEmail(normalizzaEmail(emailInserita));
    if (!utente) {
      this.hashFittizio ??= this.cifratura.calcola("password-fittizia-per-il-tempo");
      await this.cifratura.verifica(await this.hashFittizio, password);
      throw new UnauthorizedException(CREDENZIALI_ERRATE);
    }
    if (utente.bloccato_fino_al && utente.bloccato_fino_al > adesso) throw new TroppiTentativi();

    if (!(await this.cifratura.verifica(utente.hash_password, password))) {
      await this.utenti.registraTentativoFallito(utente.id, SOGLIA_TENTATIVI, dopo(adesso, DURATA_BLOCCO));
      throw new UnauthorizedException(CREDENZIALI_ERRATE);
    }
    // Da qui in poi chi chiama conosce la password: i messaggi possono essere più precisi.
    this.controllaUtilizzabile(utente);

    if (utente.totp_attivato_il) return { passaggio: "codice", tokenVerifica: await this.tokenVerifica(utente.id, "codice") };
    if (haRuoloProtetto(utente.ruoli.map((r) => r.ruolo))) {
      return { passaggio: "attivazione", tokenVerifica: await this.tokenVerifica(utente.id, "attivazione") };
    }
    return { passaggio: "completato", sessione: await this.completa(utente) };
  }

  // Secondo passaggio: il codice a tempo dell'app di autenticazione.
  async verificaCodice(tokenVerifica: string, codice: string): Promise<SessioneAperta> {
    const utente = await this.utenteDaTokenVerifica(tokenVerifica, "codice");
    if (!utente.totp_segreto || !utente.totp_attivato_il) throw new UnauthorizedException(CODICE_ERRATO);
    await this.controllaCodice(utente, utente.totp_segreto, codice);
    return this.completa(utente);
  }

  // Primo accesso di amministratori e volontari: si genera il segreto da inquadrare con l'app.
  async iniziaAttivazione(tokenVerifica: string): Promise<DatiAttivazione> {
    const utente = await this.utenteDaTokenVerifica(tokenVerifica, "attivazione");
    return this.preparaSegreto(utente);
  }

  async confermaAttivazione(tokenVerifica: string, codice: string): Promise<SessioneAperta> {
    const utente = await this.utenteDaTokenVerifica(tokenVerifica, "attivazione");
    await this.attiva(utente, codice);
    return this.completa(utente);
  }

  // Dal profilo, per sostenitori e soci la verifica in due passaggi è facoltativa (FR-SEC-01).
  async iniziaAttivazioneDalProfilo(utenteId: string): Promise<DatiAttivazione> {
    return this.preparaSegreto(await this.utenteAttivo(utenteId));
  }

  async confermaAttivazioneDalProfilo(utenteId: string, codice: string): Promise<void> {
    await this.attiva(await this.utenteAttivo(utenteId), codice);
  }

  async disattivaDalProfilo(utenteId: string, codice: string): Promise<void> {
    const utente = await this.utenteAttivo(utenteId);
    if (haRuoloProtetto(utente.ruoli.map((r) => r.ruolo))) {
      throw new ForbiddenException("Per amministratori e volontari la verifica in due passaggi è obbligatoria.");
    }
    if (!utente.totp_segreto || !utente.totp_attivato_il) throw new ConflictException("La verifica in due passaggi non è attiva.");
    await this.controllaCodice(utente, utente.totp_segreto, codice);
    await this.utenti.disattivaTotp(utente.id);
  }

  private async preparaSegreto(utente: UtenteCompleto): Promise<DatiAttivazione> {
    if (utente.totp_attivato_il) throw new ConflictException("La verifica in due passaggi è già attiva.");
    const segreto = generaSegretoTotp();
    await this.utenti.preparaTotp(utente.id, this.cifraturaSegreti.cifra(segreto));
    return { segreto, indirizzoOtpauth: indirizzoOtpauth(segreto, utente.email) };
  }

  private async attiva(utente: UtenteCompleto, codice: string): Promise<void> {
    if (utente.totp_attivato_il) throw new ConflictException("La verifica in due passaggi è già attiva.");
    if (!utente.totp_segreto) throw new ConflictException("Prima genera il codice da inquadrare con l'app di autenticazione.");
    await this.controllaCodice(utente, utente.totp_segreto, codice);
    await this.utenti.attivaTotp(utente.id, this.orologio.adesso());
  }

  // I codici sbagliati contano come le password sbagliate: dopo 5 errori scatta il blocco.
  private async controllaCodice(utente: UtenteCompleto, segretoCifrato: string, codice: string): Promise<void> {
    const adesso = this.orologio.adesso();
    if (utente.bloccato_fino_al && utente.bloccato_fino_al > adesso) throw new TroppiTentativi();
    if (!verificaTotp(this.cifraturaSegreti.decifra(segretoCifrato), codice, adesso)) {
      await this.utenti.registraTentativoFallito(utente.id, SOGLIA_TENTATIVI, dopo(adesso, DURATA_BLOCCO));
      throw new ErroreValidazione([{ campo: "codice", messaggio: CODICE_ERRATO }]);
    }
  }

  private controllaUtilizzabile(utente: UtenteCompleto): void {
    if (utente.stato !== "attivo") throw new ForbiddenException("Il tuo account non è attivo. Per informazioni scrivi all'associazione.");
    if (!utente.email_confermata_il) {
      throw new ForbiddenException("Prima conferma la tua email: apri il link che ti abbiamo mandato, oppure chiedine uno nuovo.");
    }
  }

  private async completa(utente: UtenteCompleto): Promise<SessioneAperta> {
    const sessione = await this.sessioni.apriPerUtente(utente);
    await this.utenti.registraAccesso(utente.id, this.orologio.adesso());
    return sessione;
  }

  private tokenVerifica(utenteId: string, fase: ContenutoTokenVerifica["fase"]): Promise<string> {
    return this.jwt.signAsync({ sub: utenteId, fase } satisfies ContenutoTokenVerifica, {
      audience: PUBBLICO_DUE_PASSAGGI,
      expiresIn: Math.floor(DURATA_TOKEN_DUE_PASSAGGI / 1000),
    });
  }

  private async utenteDaTokenVerifica(token: string, fase: ContenutoTokenVerifica["fase"]): Promise<UtenteCompleto> {
    let contenuto: ContenutoTokenVerifica;
    try {
      contenuto = await this.jwt.verifyAsync<ContenutoTokenVerifica>(token, { audience: PUBBLICO_DUE_PASSAGGI });
    } catch {
      throw new UnauthorizedException("Il tempo per inserire il codice è scaduto: accedi di nuovo.");
    }
    if (contenuto.fase !== fase) throw new UnauthorizedException("Accedi di nuovo per continuare.");
    const utente = await this.utenti.trovaPerId(contenuto.sub);
    if (!utente) throw new UnauthorizedException("Accedi di nuovo per continuare.");
    this.controllaUtilizzabile(utente);
    return utente;
  }

  private async utenteAttivo(utenteId: string): Promise<UtenteCompleto> {
    const utente = await this.utenti.trovaPerId(utenteId);
    if (!utente || utente.stato !== "attivo") throw new UnauthorizedException("Devi accedere per continuare.");
    return utente;
  }
}
