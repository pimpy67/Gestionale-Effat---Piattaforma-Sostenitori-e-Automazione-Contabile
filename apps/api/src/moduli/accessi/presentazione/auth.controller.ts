import { Body, Controller, Get, HttpCode, HttpStatus, Post, Req, Res, UseGuards } from "@nestjs/common";
import { ApiAcceptedResponse, ApiNoContentResponse, ApiOkResponse, ApiOperation, ApiTags, ApiTooManyRequestsResponse } from "@nestjs/swagger";
import { SkipThrottle, ThrottlerGuard } from "@nestjs/throttler";
import type { Request, Response } from "express";
import { IdentitaFacoltativa, Pubblica } from "../../../comune/sicurezza/decoratori";
import type { Identita } from "../../../comune/sicurezza/identita";
import { PortaAccessi } from "../applicazione/porta-accessi";
import { ServizioAccessi } from "../applicazione/servizio-accessi";
import { ServizioCambioEmail } from "../applicazione/servizio-cambio-email";
import { ServizioLinkVetrina } from "../applicazione/servizio-link-vetrina";
import { ServizioPassword } from "../applicazione/servizio-password";
import { ServizioRegistrazione } from "../applicazione/servizio-registrazione";
import { ServizioSessioni, SessioneAperta } from "../applicazione/servizio-sessioni";
import {
  AccessoDto,
  EmailDto,
  NuovoInvioDto,
  OspiteDto,
  RegistrazioneDto,
  ReimpostazionePasswordDto,
  TokenDto,
  TokenVerificaDto,
  VerificaCodiceDto,
} from "./dto";
import {
  AperturaRisposta,
  AttivazioneRisposta,
  cancellaCookieRinnovo,
  EsitoAccessoRisposta,
  leggiCookieRinnovo,
  MessaggioRisposta,
  scriviCookieRinnovo,
  SessioneRisposta,
  vistaSessione,
} from "./viste";

const CONTROLLA_EMAIL = "Controlla la tua email: se l'indirizzo è corretto, ti abbiamo mandato un link.";

// Route di registrazione e accesso (cap. 11.1 "/auth/…"): pubbliche, con il limite di tentativi
// per indirizzo IP e per email (cap. 13.1). Nessuna risposta rivela se un'email è registrata.
@ApiTags("accessi")
@ApiTooManyRequestsResponse({ description: "Troppi tentativi: riprovare più tardi" })
@Pubblica()
@UseGuards(ThrottlerGuard)
@Controller("auth")
export class AuthController {
  constructor(
    private readonly registrazione: ServizioRegistrazione,
    private readonly accessi: ServizioAccessi,
    private readonly password: ServizioPassword,
    private readonly sessioni: ServizioSessioni,
    private readonly cambioEmail: ServizioCambioEmail,
    private readonly porta: PortaAccessi,
    private readonly linkVetrina: ServizioLinkVetrina,
  ) {}

  // La leggono le pagine d'ingresso: non deve consumare i tentativi di chi sta per accedere.
  @Get("apertura")
  @SkipThrottle({ ip: true, email: true })
  @ApiOperation({ summary: "Dice se l'area riservata è aperta a tutti (FR-REG-07)" })
  @ApiOkResponse({ type: AperturaRisposta })
  async apertura(): Promise<AperturaRisposta> {
    return { aperta: await this.porta.aperta() };
  }

  @Post("registrazione")
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiOperation({ summary: "Registrazione libera del simpatizzante (FR-REG-01, SOS-01)" })
  @ApiAcceptedResponse({ type: MessaggioRisposta })
  async registra(@Body() dati: RegistrazioneDto, @IdentitaFacoltativa() identita?: Identita): Promise<MessaggioRisposta> {
    await this.registrazione.registra(dati, identita);
    return { messaggio: CONTROLLA_EMAIL };
  }

  @Post("conferma-email")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Conferma l'email con il link ricevuto ed entra nell'area riservata (SOS-01 AC-02)" })
  @ApiOkResponse({ type: SessioneRisposta })
  async confermaEmail(@Body() { token }: TokenDto, @Res({ passthrough: true }) risposta: Response): Promise<SessioneRisposta> {
    return this.consegna(risposta, await this.registrazione.confermaEmail(token));
  }

  @Post("conferma-email/nuovo-invio")
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiOperation({ summary: "Chiede un nuovo link di conferma (SOS-01 AC-06)" })
  @ApiAcceptedResponse({ type: MessaggioRisposta })
  async nuovoInvio(@Body() { email, richiesta }: NuovoInvioDto): Promise<MessaggioRisposta> {
    await this.registrazione.nuovoInvioConferma(email, richiesta);
    return { messaggio: CONTROLLA_EMAIL };
  }

  @Post("cambio-email/conferma")
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: "Conferma la nuova email con il link ricevuto (FR-SEC-02, SOS-09 AC-02)" })
  @ApiNoContentResponse()
  async confermaCambioEmail(@Body() { token }: TokenDto): Promise<void> {
    await this.cambioEmail.conferma(token);
  }

  @Post("accesso")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Accesso con email e password; per amministratori e volontari segue il codice a tempo" })
  @ApiOkResponse({ type: EsitoAccessoRisposta })
  async accedi(@Body() { email, password }: AccessoDto, @Res({ passthrough: true }) risposta: Response): Promise<EsitoAccessoRisposta> {
    const esito = await this.accessi.accedi(email, password);
    if (esito.passaggio === "completato") return { passaggio: "completato", ...this.consegna(risposta, esito.sessione) };
    return { passaggio: esito.passaggio, tokenVerifica: esito.tokenVerifica };
  }

  @Post("due-passaggi/verifica")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Secondo passaggio dell'accesso: il codice dell'app di autenticazione" })
  @ApiOkResponse({ type: SessioneRisposta })
  async verificaCodice(@Body() dati: VerificaCodiceDto, @Res({ passthrough: true }) risposta: Response): Promise<SessioneRisposta> {
    return this.consegna(risposta, await this.accessi.verificaCodice(dati.tokenVerifica, dati.codice));
  }

  @Post("due-passaggi/attivazione")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Primo accesso di amministratori e volontari: genera il segreto da inquadrare" })
  @ApiOkResponse({ type: AttivazioneRisposta })
  iniziaAttivazione(@Body() { tokenVerifica }: TokenVerificaDto): Promise<AttivazioneRisposta> {
    return this.accessi.iniziaAttivazione(tokenVerifica);
  }

  @Post("due-passaggi/conferma")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Conferma l'attivazione con il primo codice ed entra" })
  @ApiOkResponse({ type: SessioneRisposta })
  async confermaAttivazione(@Body() dati: VerificaCodiceDto, @Res({ passthrough: true }) risposta: Response): Promise<SessioneRisposta> {
    return this.consegna(risposta, await this.accessi.confermaAttivazione(dati.tokenVerifica, dati.codice));
  }

  // Parte da solo a ogni ricarica della pagina e non contiene un'email: resta il solo limite al minuto per indirizzo IP.
  @Post("rinnovo")
  @SkipThrottle({ email: true })
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Nuovo token di accesso con il token di rinnovo del cookie, che viene sostituito" })
  @ApiOkResponse({ type: SessioneRisposta })
  async rinnova(@Req() richiesta: Request, @Res({ passthrough: true }) risposta: Response): Promise<SessioneRisposta> {
    try {
      return this.consegna(risposta, await this.sessioni.rinnova(leggiCookieRinnovo(richiesta)));
    } catch (errore) {
      cancellaCookieRinnovo(risposta);
      throw errore;
    }
  }

  @Post("uscita")
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: "Esce: il token di rinnovo viene annullato sul server" })
  @ApiNoContentResponse()
  async esci(@Req() richiesta: Request, @Res({ passthrough: true }) risposta: Response): Promise<void> {
    await this.sessioni.chiudi(leggiCookieRinnovo(richiesta));
    cancellaCookieRinnovo(risposta);
  }

  @Post("password/recupero")
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiOperation({ summary: "Password dimenticata: manda un link a scadenza e monouso" })
  @ApiAcceptedResponse({ type: MessaggioRisposta })
  async recupero(@Body() { email }: EmailDto): Promise<MessaggioRisposta> {
    await this.password.richiediRecupero(email);
    return { messaggio: CONTROLLA_EMAIL };
  }

  @Post("password/reimpostazione")
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: "Sceglie la nuova password dal link; tutte le sessioni si chiudono" })
  @ApiNoContentResponse()
  async reimposta(@Body() dati: ReimpostazionePasswordDto): Promise<void> {
    await this.password.reimposta(dati.token, dati.password);
  }

  @Post("ospite")
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiOperation({ summary: "Accesso ospite: solo email e presa visione dell'informativa (FR-REG-05)" })
  @ApiAcceptedResponse({ type: MessaggioRisposta })
  async ospite(@Body() dati: OspiteDto): Promise<MessaggioRisposta> {
    await this.registrazione.richiediAccessoOspite(dati.email, dati.presaVisioneInformativa, dati.richiesta);
    return { messaggio: CONTROLLA_EMAIL };
  }

  @Post("ospite/accesso")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Entra come ospite con il link ricevuto" })
  @ApiOkResponse({ type: SessioneRisposta })
  async entraOspite(@Body() { token }: TokenDto, @Res({ passthrough: true }) risposta: Response): Promise<SessioneRisposta> {
    return this.consegna(risposta, await this.registrazione.entraComeOspite(token));
  }

  @Post("ospite/link")
  @SkipThrottle({ email: true })
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Entra nella vetrina con il link diretto, senza email (FR-REG-08)" })
  @ApiOkResponse({ type: SessioneRisposta })
  async entraConLink(@Body() { token }: TokenDto, @Res({ passthrough: true }) risposta: Response): Promise<SessioneRisposta> {
    return this.consegna(risposta, await this.linkVetrina.entra(token));
  }

  private consegna(risposta: Response, sessione: SessioneAperta): SessioneRisposta {
    scriviCookieRinnovo(risposta, sessione);
    return vistaSessione(sessione);
  }
}
