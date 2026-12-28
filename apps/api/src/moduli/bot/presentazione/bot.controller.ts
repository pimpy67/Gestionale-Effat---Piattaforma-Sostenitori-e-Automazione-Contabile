import { BadRequestException, Body, Controller, Get, NotFoundException, Param, Post, Query, UploadedFiles, UseGuards, UseInterceptors } from "@nestjs/common";
import { FilesInterceptor } from "@nestjs/platform-express";
import { ApiBearerAuth, ApiBody, ApiConsumes, ApiCreatedResponse, ApiExtraModels, ApiForbiddenResponse, ApiHeader, ApiOkResponse, ApiOperation, ApiTags, ApiUnprocessableEntityResponse, getSchemaPath } from "@nestjs/swagger";
import { plainToInstance } from "class-transformer";
import { validateSync } from "class-validator";
import { ErroreValidazione } from "../../../comune/errori/errore-validazione";
import { Orologio } from "../../../comune/orologio/orologio";
import { parole } from "../../../comune/ricerca";
import { Pubblica } from "../../../comune/sicurezza/decoratori";
import { anniCompiuti } from "../../famiglie/dominio/eta";
import { DIMENSIONE_MASSIMA_SCANSIONE } from "../../famiglie/dominio/scansione";
import { oggiInItalia } from "../../famiglie/dominio/uscita";
import { RepositoryConsegne } from "../../interventi/dati/repository-consegne";
import { ServizioMedia } from "../../media/applicazione/servizio-media";
import { ServizioCollegamenti, type VolontarioBot } from "../applicazione/servizio-collegamenti";
import { ServizioInvii, verificaPermesso } from "../applicazione/servizio-invii";
import { RepositoryBeneficiari } from "../dati/repository-beneficiari";
import { BotGuard, SenzaVolontario, Volontario } from "./bot.guard";
import { CandidatoBotRisposta, CategoriaBotRisposta, CercaCandidatiDto, CollegaDto, ConsensiBotRisposta, EsitoInvioRisposta, InterventiBeneficiarioDto, InterventoBotRisposta, InvioDto, MASSIMO_FILE, VolontarioBotRisposta } from "./dto";

const vista = ({ nome, amministratore, permessi }: VolontarioBot): VolontarioBotRisposta => ({ nome, amministratore, permessi });

// Le API per il bot social (cap. 11.5, FR-BOT-01…06). "Pubblica" vuol dire solo senza sessione di un utente:
// ogni rotta passa da BotGuard, che controlla il token del bot e il volontario collegato.
@ApiTags("bot")
@ApiBearerAuth("bot")
@ApiHeader({ name: "X-Telegram-Id", required: false, description: "L'account Telegram del volontario. Serve ovunque, tranne nel collegamento" })
@ApiForbiddenResponse({ description: "Volontario non collegato, disattivato o senza il permesso" })
@Pubblica()
@UseGuards(BotGuard)
@Controller("bot")
export class BotController {
  constructor(
    private readonly collegamenti: ServizioCollegamenti,
    private readonly invii: ServizioInvii,
    private readonly beneficiari: RepositoryBeneficiari,
    private readonly consegne: RepositoryConsegne,
    private readonly media: ServizioMedia,
    private readonly orologio: Orologio,
  ) {}

  @Post("collegamenti")
  @SenzaVolontario()
  @ApiOperation({ summary: "Collega l'account Telegram con il codice usa e getta (VOL-04 AC-01)" })
  @ApiCreatedResponse({ type: VolontarioBotRisposta })
  async collega(@Body() { codice, telegramId }: CollegaDto): Promise<VolontarioBotRisposta> {
    return vista(await this.collegamenti.collega(codice, telegramId));
  }

  @Get("volontari/:telegramId/permessi")
  @ApiOperation({ summary: "Che cosa può fare il volontario (FR-BOT-02)" })
  @ApiOkResponse({ type: VolontarioBotRisposta })
  permessi(@Volontario() volontario: VolontarioBot): VolontarioBotRisposta {
    return vista(volontario);
  }

  @Get("categorie")
  @ApiOperation({ summary: "Le categorie con tipo, prezzo e checklist, sempre aggiornate (FR-BOT-03)" })
  @ApiOkResponse({ type: [CategoriaBotRisposta] })
  async categorie(): Promise<CategoriaBotRisposta[]> {
    const [categorie, inAttesa] = await Promise.all([this.beneficiari.categorie(), this.consegne.inAttesa()]);
    return categorie.map((c) => ({
      id: c.id,
      nome: c.nome,
      tipo: c.tipo,
      gruppo: c.gruppo,
      adozione: c.adozione,
      costoCentesimi: c.costo_listino_centesimi,
      perNuoveRichieste: c.in_vetrina,
      donazioniInAttesa: inAttesa.find((v) => v.id === c.id)?.donazioni ?? 0,
      checklist: c.voci_checklist.map(({ id, nome }) => ({ id, nome })),
    }));
  }

  @Get("beneficiari")
  @ApiOperation({ summary: "I candidati per il tipo di invio, al massimo 10 bambini e 10 famiglie (FR-BOT-05)" })
  @ApiOkResponse({ type: [CandidatoBotRisposta] })
  async cerca(@Volontario() volontario: VolontarioBot, @Query() { nome, tipo, tutti }: CercaCandidatiDto): Promise<CandidatoBotRisposta[]> {
    verificaPermesso(tipo, volontario);
    const adesso = this.orologio.adesso();
    const vedeFoto = volontario.permessi.some((p) => p === "aggiorna_schede" || p === "prepara_richieste"); // come nel gestionale
    const candidati = await this.beneficiari.cerca(tipo, parole(nome), tutti);
    return Promise.all(
      candidati.map(async ({ fotoId, nascita, ...c }) => ({
        ...c,
        eta: nascita && anniCompiuti(nascita.toISOString().slice(0, 10), oggiInItalia(adesso)),
        foto: fotoId && vedeFoto ? (await this.media.linkFirmato(fotoId, volontario.id, adesso)).url : null,
      })),
    );
  }

  @Get("beneficiari/:codice/consenso")
  @ApiOperation({ summary: "I consensi della famiglia, da chiedere prima di pubblicare (FR-BOT-06, FR-CON-01)" })
  @ApiOkResponse({ type: ConsensiBotRisposta })
  async consenso(@Param("codice") codice: string): Promise<ConsensiBotRisposta> {
    const trovato = await this.beneficiari.trova(codice);
    if (!trovato) throw new NotFoundException("Nel gestionale non c'è nessuno con questo codice.");
    const { padrino, pubblicazione, salute } = trovato.consensi;
    return { padrino, pubblicazione, salute };
  }

  @Get("interventi")
  @ApiOperation({ summary: "Gli aiuti pagati e non ancora rendicontati, con le prove che mancano (VOL-01 AC-01)" })
  @ApiOkResponse({ type: [InterventoBotRisposta] })
  async interventi(@Volontario() volontario: VolontarioBot, @Query() { beneficiario }: InterventiBeneficiarioDto): Promise<InterventoBotRisposta[]> {
    verificaPermesso("aiuto_consegnato", volontario);
    return (await this.beneficiari.daRendicontare(beneficiario)).map((i) => ({
      id: i.id,
      categoria: i.categoria.nome,
      titolo: i.richiesta?.titolo ?? null,
      stato: i.stato,
      dal: i.creato_il.toISOString(),
      prove: i.prove.map((p) => ({ id: p.id, nome: p.nome, completata: p._count.contenuti > 0 })),
    }));
  }

  @Post("invii")
  @ApiOperation({ summary: "Riceve foto e testi di un invio: si salva tutto o niente, e un invio ripetuto non crea doppioni (FR-BOT-06). Con 403, 409 o 422 l'invio è rifiutato: il bot mostra il motivo e non riprova. Con 5xx o senza risposta riprova dopo 10 minuti con la stessa chiave" })
  @ApiConsumes("multipart/form-data")
  @ApiExtraModels(InvioDto)
  @ApiBody({ schema: { type: "object", required: ["dati"], properties: { dati: { type: "string", description: "InvioDto in JSON", allOf: [{ $ref: getSchemaPath(InvioDto) }] }, file: { type: "array", maxItems: MASSIMO_FILE, items: { type: "string", format: "binary" }, description: "Foto JPG o PNG, o PDF, fino a 10 MB l'uno" } } } })
  @ApiCreatedResponse({ type: EsitoInvioRisposta })
  @ApiUnprocessableEntityResponse({ description: "Invio rifiutato: il motivo è in detail" })
  @UseInterceptors(FilesInterceptor("file", MASSIMO_FILE, { limits: { fileSize: DIMENSIONE_MASSIMA_SCANSIONE } }))
  ricevi(@Volontario() volontario: VolontarioBot, @UploadedFiles() file: { buffer: Buffer }[] = [], @Body() corpo: Record<string, unknown>): Promise<EsitoInvioRisposta> {
    return this.invii.ricevi(leggiDati(corpo.dati, file.length), file.map((f) => f.buffer), volontario);
  }
}

// I dati arrivano come testo accanto ai file: si controllano con le stesse regole degli altri corpi JSON.
function leggiDati(testo: unknown, quantiFile: number): InvioDto {
  let grezzi: unknown;
  try {
    grezzi = JSON.parse(String(testo));
  } catch {
    grezzi = null;
  }
  if (typeof grezzi !== "object" || grezzi === null || Array.isArray(grezzi)) throw new BadRequestException("Il campo dati deve contenere un oggetto JSON.");
  const dati = plainToInstance(InvioDto, grezzi);
  const errori = validateSync(dati, { whitelist: true, forbidNonWhitelisted: true });
  if (errori.length) throw ErroreValidazione.daValidazione(errori);
  if (dati.file.length !== quantiFile) throw new ErroreValidazione([{ campo: "file", messaggio: `Le descrizioni sono ${dati.file.length} e i file ${quantiFile}: devono essere lo stesso numero.` }]);
  // Senza risposta non si può sapere se il testo va nel campo sanitario: meglio fermarsi (VOL-02 AC-07).
  if (dati.salute === undefined && (dati.testo?.trim() || dati.file.some((f) => f.testo?.trim()))) throw new ErroreValidazione([{ campo: "salute", messaggio: "Indica se il testo contiene informazioni sulla salute." }]);
  return dati;
}
