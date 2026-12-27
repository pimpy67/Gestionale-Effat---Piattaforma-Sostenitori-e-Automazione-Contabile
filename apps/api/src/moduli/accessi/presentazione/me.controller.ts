import { Body, Controller, Get, HttpCode, HttpStatus, Patch, Post, Res, UseGuards } from "@nestjs/common";
import { ApiAcceptedResponse, ApiBearerAuth, ApiNoContentResponse, ApiOkResponse, ApiOperation, ApiTags } from "@nestjs/swagger";
import { ThrottlerGuard } from "@nestjs/throttler";
import type { Response } from "express";
import { IdentitaCorrente, Ruoli } from "../../../comune/sicurezza/decoratori";
import type { Identita } from "../../../comune/sicurezza/identita";
import { ServizioAccessi } from "../applicazione/servizio-accessi";
import { ServizioCambioEmail } from "../applicazione/servizio-cambio-email";
import { ServizioPassword } from "../applicazione/servizio-password";
import { ServizioProfilo } from "../applicazione/servizio-profilo";
import { CambioEmailDto, CambioPasswordDto, CodiceDto, ModificaProfiloDto, PreferenzeDto } from "./dto";
import { AttivazioneRisposta, MessaggioRisposta, PreferenzeRisposta, ProfiloRisposta, scriviCookieRinnovo, SessioneRisposta, vistaProfilo, vistaSessione } from "./viste";

// Ruoli degli utenti con un account (tutti tranne l'ospite).
const CON_ACCOUNT = ["simpatizzante", "sostenitore", "volontario", "amministratore", "socio"] as const;

// "/me": ogni utente, solo sui propri dati (cap. 11.1).
@ApiTags("profilo")
@ApiBearerAuth()
@Controller("me")
export class MeController {
  constructor(
    private readonly profilo: ServizioProfilo,
    private readonly password: ServizioPassword,
    private readonly accessi: ServizioAccessi,
    private readonly cambioEmail: ServizioCambioEmail,
  ) {}

  @Get()
  @ApiOperation({ summary: "Profilo di chi ha fatto l'accesso: nome, ruoli e permessi aggiornati (cap. 13.1)" })
  @ApiOkResponse({ type: ProfiloRisposta })
  async leggi(@IdentitaCorrente() identita: Identita): Promise<ProfiloRisposta> {
    return vistaProfilo(await this.profilo.profilo(identita));
  }

  @Patch()
  @Ruoli(...CON_ACCOUNT)
  @ApiOperation({ summary: "Modifica nome e cognome" })
  @ApiOkResponse({ type: ProfiloRisposta })
  async modifica(@IdentitaCorrente() identita: Identita, @Body() dati: ModificaProfiloDto): Promise<ProfiloRisposta> {
    const utente = await this.profilo.aggiorna(identita.id, dati);
    return vistaProfilo({ tipo: "utente", utente });
  }

  @Get("preferenze")
  @Ruoli(...CON_ACCOUNT)
  @ApiOperation({ summary: "Le comunicazioni a scelta (FR-COM-01)" })
  @ApiOkResponse({ type: PreferenzeRisposta })
  preferenze(@IdentitaCorrente() identita: Identita): Promise<PreferenzeRisposta> {
    return this.profilo.leggiPreferenze(identita.id);
  }

  @Patch("preferenze")
  @Ruoli(...CON_ACCOUNT)
  @ApiOperation({ summary: "Attiva o disattiva una comunicazione: vale da subito (SOS-09 AC-01)" })
  @ApiOkResponse({ type: PreferenzeRisposta })
  salvaPreferenze(@IdentitaCorrente() identita: Identita, @Body() dati: PreferenzeDto): Promise<PreferenzeRisposta> {
    return this.profilo.salvaPreferenze(identita.id, dati);
  }

  @Post("email")
  @HttpCode(HttpStatus.ACCEPTED)
  @UseGuards(ThrottlerGuard) // manda email a un indirizzo scelto da chi scrive
  @Ruoli(...CON_ACCOUNT)
  @ApiOperation({ summary: "Chiede di cambiare email: link sulla nuova e avviso alla vecchia (FR-SEC-02)" })
  @ApiAcceptedResponse({ type: MessaggioRisposta })
  async cambiaEmail(@IdentitaCorrente() identita: Identita, @Body() { email, password }: CambioEmailDto): Promise<MessaggioRisposta> {
    await this.cambioEmail.richiedi(identita.id, email, password);
    return { messaggio: "Apri il link che ti abbiamo mandato alla nuova email. Fino ad allora entri con quella di prima." };
  }

  @Post("richiesta-cancellazione")
  @HttpCode(HttpStatus.NO_CONTENT)
  @Ruoli(...CON_ACCOUNT)
  @ApiOperation({ summary: "Chiede di cancellare l'account: la gestisce l'amministratore (SOS-09 AC-05)" })
  @ApiNoContentResponse()
  async richiediCancellazione(@IdentitaCorrente() identita: Identita): Promise<void> {
    await this.profilo.richiediCancellazione(identita.id);
  }

  @Patch("password")
  @Ruoli(...CON_ACCOUNT)
  @ApiOperation({ summary: "Cambia la password: tutte le sessioni si chiudono e ne resta aperta una nuova" })
  @ApiOkResponse({ type: SessioneRisposta })
  async cambiaPassword(
    @IdentitaCorrente() identita: Identita,
    @Body() dati: CambioPasswordDto,
    @Res({ passthrough: true }) risposta: Response,
  ): Promise<SessioneRisposta> {
    const sessione = await this.password.cambia(identita.id, dati.passwordAttuale, dati.nuovaPassword);
    scriviCookieRinnovo(risposta, sessione);
    return vistaSessione(sessione);
  }

  @Post("due-passaggi")
  @HttpCode(HttpStatus.OK)
  @Ruoli(...CON_ACCOUNT)
  @ApiOperation({ summary: "Attiva la verifica in due passaggi (facoltativa per sostenitori e soci)" })
  @ApiOkResponse({ type: AttivazioneRisposta })
  iniziaDuePassaggi(@IdentitaCorrente() identita: Identita): Promise<AttivazioneRisposta> {
    return this.accessi.iniziaAttivazioneDalProfilo(identita.id);
  }

  @Post("due-passaggi/conferma")
  @HttpCode(HttpStatus.NO_CONTENT)
  @Ruoli(...CON_ACCOUNT)
  @ApiOperation({ summary: "Conferma l'attivazione con il primo codice" })
  @ApiNoContentResponse()
  async confermaDuePassaggi(@IdentitaCorrente() identita: Identita, @Body() { codice }: CodiceDto): Promise<void> {
    await this.accessi.confermaAttivazioneDalProfilo(identita.id, codice);
  }

  @Post("due-passaggi/disattivazione")
  @HttpCode(HttpStatus.NO_CONTENT)
  @Ruoli(...CON_ACCOUNT)
  @ApiOperation({ summary: "Disattiva la verifica in due passaggi; non consentito ad amministratori e volontari" })
  @ApiNoContentResponse()
  async disattivaDuePassaggi(@IdentitaCorrente() identita: Identita, @Body() { codice }: CodiceDto): Promise<void> {
    await this.accessi.disattivaDalProfilo(identita.id, codice);
  }
}
