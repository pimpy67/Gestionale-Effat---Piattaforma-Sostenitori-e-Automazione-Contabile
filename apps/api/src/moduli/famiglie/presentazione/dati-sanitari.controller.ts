import { Body, Controller, Delete, Get, Header, HttpCode, NotFoundException, Param, ParseUUIDPipe, Post } from "@nestjs/common";
import { ApiBearerAuth, ApiCreatedResponse, ApiNoContentResponse, ApiOkResponse, ApiOperation, ApiTags, ApiUnprocessableEntityResponse } from "@nestjs/swagger";
import { IdentitaCorrente, Ruoli } from "../../../comune/sicurezza/decoratori";
import type { Identita } from "../../../comune/sicurezza/identita";
import { ServizioDatiSanitari, type NotaSanitaria } from "../applicazione/servizio-dati-sanitari";
import { ScriviNotaSanitariaDto } from "./dto";
import { DatiSanitariRisposta, NotaSanitariaRisposta } from "./risposte";

const ID = new ParseUUIDPipe({ exceptionFactory: () => new NotFoundException("Nota non trovata.") });
const comeRisposta = (nota: NotaSanitaria): NotaSanitariaRisposta => ({ id: nota.id, testo: nota.testo, creatoIl: nota.creato_il.toISOString() });

// Dati sanitari (art. 9 GDPR): solo l'amministratore, e la regola non è configurabile (FR-RUO-02).
@ApiTags("dati sanitari")
@ApiBearerAuth()
@Ruoli("amministratore")
@Controller("bambini/:codice/dati-sanitari")
export class DatiSanitariController {
  constructor(private readonly datiSanitari: ServizioDatiSanitari) {}

  @Get()
  @Header("Cache-Control", "no-store") // il browser non ne tiene una copia
  @ApiOperation({ summary: "Note sanitarie del bambino; ogni lettura è registrata. Senza consenso i testi non escono (FR-CON-01)" })
  @ApiOkResponse({ type: DatiSanitariRisposta })
  async leggi(@IdentitaCorrente() autore: Identita, @Param("codice") codice: string): Promise<DatiSanitariRisposta> {
    const { consenso, note } = await this.datiSanitari.leggi(codice, autore.id);
    return { consenso, note: note.map(comeRisposta) };
  }

  @Post()
  @ApiOperation({ summary: "Aggiunge una nota sanitaria: serve il consenso della famiglia (FR-CON-01)" })
  @ApiCreatedResponse({ type: NotaSanitariaRisposta })
  @ApiUnprocessableEntityResponse({ description: "La famiglia non ha dato il consenso, o lo ha revocato" })
  async aggiungi(@IdentitaCorrente() autore: Identita, @Param("codice") codice: string, @Body() dati: ScriviNotaSanitariaDto): Promise<NotaSanitariaRisposta> {
    return comeRisposta(await this.datiSanitari.aggiungi(codice, dati.testo, autore.id));
  }

  @Delete(":notaId")
  @HttpCode(204)
  @ApiOperation({ summary: "Cancella una nota sanitaria, anche dopo la revoca del consenso" })
  @ApiNoContentResponse()
  async elimina(@IdentitaCorrente() autore: Identita, @Param("codice") codice: string, @Param("notaId", ID) notaId: string): Promise<void> {
    await this.datiSanitari.elimina(codice, notaId, autore.id);
  }
}
