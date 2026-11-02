import { Body, Controller, Get, HttpCode, HttpStatus, NotFoundException, Param, ParseUUIDPipe, Patch, Post, Query } from "@nestjs/common";
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiTags } from "@nestjs/swagger";
import { IdentitaCorrente, Ruoli } from "../../../comune/sicurezza/decoratori";
import type { Identita } from "../../../comune/sicurezza/identita";
import { ServizioUtenti } from "../applicazione/servizio-utenti";
import { FiltriUtentiDto, ModificaUtenteDto } from "./dto";
import { PaginaUtentiRisposta, UtenteRisposta, vistaPaginaUtenti, vistaUtente } from "./viste";

// Un id che non è un UUID non può essere un utente: 404 come per un id inesistente.
const ID = new ParseUUIDPipe({ exceptionFactory: () => new NotFoundException("Utente non trovato.") });

// "/utenti": solo l'amministratore (cap. 11.1, 13.2). Ogni modifica è registrata (AMM-08 AC-05).
@ApiTags("utenti")
@ApiBearerAuth()
@Ruoli("amministratore")
@Controller("utenti")
export class UtentiController {
  constructor(private readonly utenti: ServizioUtenti) {}

  @Get()
  @ApiOperation({ summary: "Elenco paginato degli utenti, con filtri per ruolo, stato e testo" })
  @ApiOkResponse({ type: PaginaUtentiRisposta })
  async elenco(@Query() filtri: FiltriUtentiDto): Promise<PaginaUtentiRisposta> {
    const { ruolo, stato, cerca } = filtri;
    return vistaPaginaUtenti(await this.utenti.elenco({ ruolo, stato, cerca }, filtri));
  }

  @Get(":id")
  @ApiOperation({ summary: "Dettaglio di un utente" })
  @ApiOkResponse({ type: UtenteRisposta })
  async dettaglio(@Param("id", ID) id: string): Promise<UtenteRisposta> {
    return vistaUtente(await this.utenti.dettaglio(id));
  }

  @Patch(":id")
  @ApiOperation({ summary: "Ruoli assegnati a mano e azioni abilitate al volontario (AMM-08, FR-RUO-01)" })
  @ApiOkResponse({ type: UtenteRisposta })
  async modifica(@IdentitaCorrente() autore: Identita, @Param("id", ID) id: string, @Body() dati: ModificaUtenteDto): Promise<UtenteRisposta> {
    return vistaUtente(await this.utenti.modifica(autore.id, id, dati));
  }

  @Post(":id/disattivazione")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Disattiva l'account: niente più accesso e tutte le sessioni chiuse (FR-REG-02)" })
  @ApiOkResponse({ type: UtenteRisposta })
  async disattiva(@IdentitaCorrente() autore: Identita, @Param("id", ID) id: string): Promise<UtenteRisposta> {
    return vistaUtente(await this.utenti.disattiva(autore.id, id));
  }

  @Post(":id/riattivazione")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Riattiva un account disattivato" })
  @ApiOkResponse({ type: UtenteRisposta })
  async riattiva(@IdentitaCorrente() autore: Identita, @Param("id", ID) id: string): Promise<UtenteRisposta> {
    return vistaUtente(await this.utenti.riattiva(autore.id, id));
  }
}
