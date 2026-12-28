import { Controller, Delete, Get, HttpCode, NotFoundException, Param, ParseUUIDPipe, Post } from "@nestjs/common";
import { ApiBearerAuth, ApiCreatedResponse, ApiNoContentResponse, ApiOkResponse, ApiOperation, ApiTags } from "@nestjs/swagger";
import { IdentitaCorrente, Ruoli } from "../../../comune/sicurezza/decoratori";
import type { Identita } from "../../../comune/sicurezza/identita";
import { ServizioCollegamenti } from "../applicazione/servizio-collegamenti";
import { CodiceTelegramRisposta, StatoTokenBotRisposta, TokenBotRisposta } from "./dto";

const ID = new ParseUUIDPipe({ exceptionFactory: () => new NotFoundException("Utente non trovato.") });
const NIENTE = "Nessun account Telegram collegato.";

// Dal gestionale: il volontario collega il suo Telegram, l'amministratore gestisce il token del bot (FR-BOT-02, cap. 13.1).
@ApiTags("bot")
@ApiBearerAuth()
@Controller()
export class CollegamentiController {
  constructor(private readonly collegamenti: ServizioCollegamenti) {}

  @Post("me/telegram")
  @Ruoli("volontario", "amministratore")
  @ApiOperation({ summary: "Crea il codice “Collega Telegram”: vale 10 minuti e una volta sola (VOL-04 AC-01)" })
  @ApiCreatedResponse({ type: CodiceTelegramRisposta })
  async codice(@IdentitaCorrente() chi: Identita): Promise<CodiceTelegramRisposta> {
    const { codice, scadeIl } = await this.collegamenti.creaCodice(chi.id);
    return { codice, scadeIl: scadeIl.toISOString() };
  }

  @Delete("me/telegram")
  @HttpCode(204)
  @Ruoli("volontario", "amministratore")
  @ApiOperation({ summary: "Scollega il proprio account Telegram" })
  @ApiNoContentResponse()
  async scollegaMio(@IdentitaCorrente() chi: Identita): Promise<void> {
    if (!(await this.collegamenti.scollega(chi.id, chi.id))) throw new NotFoundException(NIENTE);
  }

  @Delete("utenti/:id/telegram")
  @HttpCode(204)
  @Ruoli("amministratore")
  @ApiOperation({ summary: "Scollega l'account Telegram di un volontario, per esempio se perde il telefono" })
  @ApiNoContentResponse()
  async scollega(@IdentitaCorrente() autore: Identita, @Param("id", ID) id: string): Promise<void> {
    if (!(await this.collegamenti.scollega(id, autore.id))) throw new NotFoundException(NIENTE);
  }

  @Get("impostazioni/bot")
  @Ruoli("amministratore")
  @ApiOperation({ summary: "Se c'è un token del bot e da quando" })
  @ApiOkResponse({ type: StatoTokenBotRisposta })
  async statoToken(): Promise<StatoTokenBotRisposta> {
    return { creatoIl: (await this.collegamenti.statoToken())?.creatoIl.toISOString() ?? null };
  }

  @Post("impostazioni/bot/token")
  @Ruoli("amministratore")
  @ApiOperation({ summary: "Genera il token del bot: si vede una volta sola e quello di prima smette di funzionare" })
  @ApiCreatedResponse({ type: TokenBotRisposta })
  async rigenera(@IdentitaCorrente() autore: Identita): Promise<TokenBotRisposta> {
    return { token: await this.collegamenti.rigeneraToken(autore.id) };
  }
}
