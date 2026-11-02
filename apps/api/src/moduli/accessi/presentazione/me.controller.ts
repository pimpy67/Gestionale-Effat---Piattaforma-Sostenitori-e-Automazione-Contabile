import { Body, Controller, Get, HttpCode, HttpStatus, Patch, Post, Res } from "@nestjs/common";
import { ApiBearerAuth, ApiNoContentResponse, ApiOkResponse, ApiOperation, ApiTags } from "@nestjs/swagger";
import type { Response } from "express";
import { IdentitaCorrente, Ruoli } from "../../../comune/sicurezza/decoratori";
import type { Identita } from "../../../comune/sicurezza/identita";
import { ServizioAccessi } from "../applicazione/servizio-accessi";
import { ServizioPassword } from "../applicazione/servizio-password";
import { ServizioProfilo } from "../applicazione/servizio-profilo";
import { CambioPasswordDto, CodiceDto, ModificaProfiloDto } from "./dto";
import { AttivazioneRisposta, ProfiloRisposta, scriviCookieRinnovo, SessioneRisposta, vistaProfilo, vistaSessione } from "./viste";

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
