import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  StreamableFile,
  UploadedFile,
  UseInterceptors,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { ApiBearerAuth, ApiBody, ApiConflictResponse, ApiConsumes, ApiCreatedResponse, ApiOkResponse, ApiOperation, ApiTags } from "@nestjs/swagger";
import { IdentitaCorrente, Ruoli } from "../../../comune/sicurezza/decoratori";
import type { Identita } from "../../../comune/sicurezza/identita";
import { ServizioFamiglie } from "../applicazione/servizio-famiglie";
import { DIMENSIONE_MASSIMA_SCANSIONE } from "../dominio/scansione";
import { AggiornaBambinoDto, AggiornaFamigliaDto, CreaBambinoDto, CreaFamigliaDto, RegistraModuloDto, RevocaDto, UscitaBambinoDto } from "./dto";
import { BambinoRisposta, bambinoRisposta, FamigliaRisposta, famigliaRisposta } from "./risposte";

const ID = new ParseUUIDPipe({ exceptionFactory: () => new NotFoundException("Non trovato.") });

// Famiglie, bambini e consensi sono dati sensibili: solo l'amministratore (FR-RUO-02).
@ApiTags("famiglie")
@ApiBearerAuth()
@Ruoli("amministratore")
@Controller("famiglie")
export class FamiglieController {
  constructor(private readonly famiglie: ServizioFamiglie) {}

  @Get()
  @ApiOperation({ summary: "Elenco delle famiglie con il consenso effettivo" })
  @ApiOkResponse({ type: [FamigliaRisposta] })
  async elenco(): Promise<FamigliaRisposta[]> {
    return (await this.famiglie.elenco()).map(famigliaRisposta);
  }

  @Post()
  @ApiOperation({ summary: "Nuova famiglia; riceve il codice FAM-… (FR-COD-01)" })
  @ApiCreatedResponse({ type: FamigliaRisposta })
  async crea(@IdentitaCorrente() autore: Identita, @Body() dati: CreaFamigliaDto): Promise<FamigliaRisposta> {
    return famigliaRisposta(await this.famiglie.crea(dati, autore.id));
  }

  @Get(":id")
  @ApiOperation({ summary: "Scheda della famiglia: bambini e consensi effettivi" })
  @ApiOkResponse({ type: FamigliaRisposta })
  async dettaglio(@IdentitaCorrente() autore: Identita, @Param("id", ID) id: string): Promise<FamigliaRisposta> {
    return famigliaRisposta(await this.famiglie.scheda(id, autore.id));
  }

  @Patch(":id")
  @ApiOperation({ summary: "Corregge i dati della famiglia; ogni campo cambiato va nel registro. Il codice FAM non cambia." })
  @ApiOkResponse({ type: FamigliaRisposta })
  async aggiorna(@IdentitaCorrente() autore: Identita, @Param("id", ID) id: string, @Body() dati: AggiornaFamigliaDto): Promise<FamigliaRisposta> {
    return famigliaRisposta(await this.famiglie.aggiorna(id, dati, autore.id));
  }

  @Patch("bambini/:bambinoId")
  @ApiOperation({ summary: "Corregge i dati del bambino; ogni campo cambiato va nel registro. Il codice BAM non cambia." })
  @ApiOkResponse({ type: BambinoRisposta })
  async aggiornaBambino(@IdentitaCorrente() autore: Identita, @Param("bambinoId", ID) bambinoId: string, @Body() dati: AggiornaBambinoDto): Promise<BambinoRisposta> {
    const { dataNascita, ...altri } = dati;
    return bambinoRisposta(
      await this.famiglie.aggiornaBambino(bambinoId, { ...altri, dataNascita: dataNascita === undefined ? undefined : new Date(dataNascita) }, autore.id),
    );
  }

  @Post(":id/bambini")
  @ApiOperation({ summary: "Aggiunge un bambino alla famiglia (ancora senza codice BAM)" })
  @ApiCreatedResponse({ type: BambinoRisposta })
  @ApiConflictResponse({ description: "Possibile doppione: per proseguire si ripete l'invio con confermaDoppione" })
  async aggiungiBambino(@IdentitaCorrente() autore: Identita, @Param("id", ID) id: string, @Body() dati: CreaBambinoDto): Promise<BambinoRisposta> {
    const { confermaDoppione = false, dataNascita, ...altri } = dati;
    return bambinoRisposta(await this.famiglie.aggiungiBambino(id, { ...altri, dataNascita: new Date(dataNascita) }, confermaDoppione, autore.id));
  }

  @Post("bambini/:bambinoId/conferma")
  @ApiOperation({ summary: "Conferma la scheda del bambino e assegna il codice BAM (FR-COD-01)" })
  @ApiCreatedResponse({ type: BambinoRisposta })
  async confermaBambino(@IdentitaCorrente() autore: Identita, @Param("bambinoId", ID) bambinoId: string): Promise<BambinoRisposta> {
    return bambinoRisposta(await this.famiglie.confermaBambino(bambinoId, autore.id));
  }

  @Post("bambini/:bambinoId/uscita")
  @HttpCode(200)
  @ApiOperation({ summary: "Il bambino esce dal programma, con data e motivo; non si cancella e lo storico resta (AMM-02 AC-04)" })
  @ApiOkResponse({ type: BambinoRisposta })
  @ApiConflictResponse({ description: "Il bambino è già uscito dal programma" })
  async esciDalProgramma(@IdentitaCorrente() autore: Identita, @Param("bambinoId", ID) bambinoId: string, @Body() dati: UscitaBambinoDto): Promise<BambinoRisposta> {
    return bambinoRisposta(await this.famiglie.esciDalProgramma(bambinoId, dati.data, dati.motivo, new Date(), autore.id));
  }

  @Post(":id/moduli-consenso")
  @ApiOperation({ summary: "Registra il modulo firmato con la scansione (PDF, JPG o PNG, fino a 10 MB) e le quattro caselle (FR-CON-01)" })
  @ApiConsumes("multipart/form-data")
  @ApiBody({
    schema: {
      type: "object",
      required: ["firmatoIl", "raccoltoDa", "scansione"],
      properties: {
        firmatoIl: { type: "string", example: "2026-12-20" },
        raccoltoDa: { type: "string", example: "Silvia" },
        scansione: { type: "string", format: "binary", description: "Scansione del modulo firmato: PDF, JPG o PNG, fino a 10 MB" },
        padrino: { type: "boolean" },
        pubblicazione: { type: "boolean" },
        compleanno: { type: "boolean" },
        salute: { type: "boolean" },
      },
    },
  })
  @ApiCreatedResponse({ type: FamigliaRisposta })
  // Senza opzione di archiviazione il file arriva in memoria (default di NestJS): poi lo scrive ServizioFamiglie.
  @UseInterceptors(
    FileInterceptor("scansione", {
      limits: { fileSize: DIMENSIONE_MASSIMA_SCANSIONE, files: 1 },
    }),
  )
  async registraModulo(
    @IdentitaCorrente() autore: Identita,
    @Param("id", ID) id: string,
    @UploadedFile() scansione: { buffer: Buffer } | undefined,
    @Body() dati: RegistraModuloDto,
  ): Promise<FamigliaRisposta> {
    if (!scansione) throw new BadRequestException("Manca la scansione del modulo.");
    return famigliaRisposta(
      await this.famiglie.registraModulo(
        id,
        {
          firmatoIl: new Date(dati.firmatoIl),
          raccoltoDa: dati.raccoltoDa,
          scopi: { padrino: dati.padrino, pubblicazione: dati.pubblicazione, compleanno: dati.compleanno, salute: dati.salute },
          scansione: scansione.buffer,
        },
        autore.id,
      ),
    );
  }

  @Get("moduli-consenso/:moduloId/scansione")
  @ApiOperation({ summary: "Scansione del modulo firmato: solo amministratore (dato sensibile)" })
  @ApiOkResponse({ description: "Il file della scansione (PDF, JPG o PNG)", content: { "application/pdf": {}, "image/jpeg": {}, "image/png": {} } })
  async scansione(@IdentitaCorrente() autore: Identita, @Param("moduloId", ID) moduloId: string): Promise<StreamableFile> {
    const { contenuto, tipo } = await this.famiglie.scansioneModulo(moduloId, autore.id);
    return new StreamableFile(contenuto, { type: tipo.mime, disposition: `inline; filename="modulo-consenso.${tipo.estensione}"` });
  }

  @Post(":id/revoche")
  @ApiOperation({ summary: "La famiglia revoca uno scopo: effetto immediato (FR-CON-01)" })
  @ApiCreatedResponse({ type: FamigliaRisposta })
  async revoca(@IdentitaCorrente() autore: Identita, @Param("id", ID) id: string, @Body() dati: RevocaDto): Promise<FamigliaRisposta> {
    return famigliaRisposta(await this.famiglie.revoca(id, dati.scopo, new Date(), autore.id));
  }
}
