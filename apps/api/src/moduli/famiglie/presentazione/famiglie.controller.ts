import {
  BadRequestException,
  Body,
  Controller,
  Get,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Post,
  StreamableFile,
  UploadedFile,
  UseInterceptors,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { ApiBearerAuth, ApiConsumes, ApiOperation, ApiTags } from "@nestjs/swagger";
import { IdentitaCorrente, Ruoli } from "../../../comune/sicurezza/decoratori";
import type { Identita } from "../../../comune/sicurezza/identita";
import { ServizioFamiglie } from "../applicazione/servizio-famiglie";
import { DIMENSIONE_MASSIMA_SCANSIONE } from "../dominio/scansione";
import { CreaBambinoDto, CreaFamigliaDto, RegistraModuloDto, RevocaDto } from "./dto";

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
  elenco() {
    return this.famiglie.elenco();
  }

  @Post()
  @ApiOperation({ summary: "Nuova famiglia; riceve il codice FAM-… (FR-COD-01)" })
  crea(@IdentitaCorrente() autore: Identita, @Body() dati: CreaFamigliaDto) {
    return this.famiglie.crea(dati, autore.id);
  }

  @Get(":id")
  @ApiOperation({ summary: "Scheda della famiglia: bambini e consensi effettivi" })
  dettaglio(@Param("id", ID) id: string) {
    return this.famiglie.dettaglio(id);
  }

  @Post(":id/bambini")
  @ApiOperation({ summary: "Aggiunge un bambino alla famiglia (ancora senza codice BAM)" })
  aggiungiBambino(@IdentitaCorrente() autore: Identita, @Param("id", ID) id: string, @Body() dati: CreaBambinoDto) {
    return this.famiglie.aggiungiBambino(
      id,
      {
        ...dati,
        dataNascita: new Date(dati.dataNascita),
      },
      autore.id,
    );
  }

  @Post("bambini/:bambinoId/conferma")
  @ApiOperation({ summary: "Conferma la scheda del bambino e assegna il codice BAM (FR-COD-01)" })
  confermaBambino(@IdentitaCorrente() autore: Identita, @Param("bambinoId", ID) bambinoId: string) {
    return this.famiglie.confermaBambino(bambinoId, autore.id);
  }

  @Post(":id/moduli-consenso")
  @ApiOperation({ summary: "Registra il modulo firmato con la scansione (PDF, JPG o PNG, fino a 10 MB) e le quattro caselle (FR-CON-01)" })
  @ApiConsumes("multipart/form-data")
  // Senza opzione di archiviazione il file arriva in memoria (default di NestJS): poi lo scrive ServizioFamiglie.
  @UseInterceptors(
    FileInterceptor("scansione", {
      limits: { fileSize: DIMENSIONE_MASSIMA_SCANSIONE, files: 1 },
    }),
  )
  registraModulo(
    @IdentitaCorrente() autore: Identita,
    @Param("id", ID) id: string,
    @UploadedFile() scansione: { buffer: Buffer } | undefined,
    @Body() dati: RegistraModuloDto,
  ) {
    if (!scansione) throw new BadRequestException("Manca la scansione del modulo.");
    return this.famiglie.registraModulo(
      id,
      {
        firmatoIl: new Date(dati.firmatoIl),
        raccoltoDa: dati.raccoltoDa,
        scopi: { padrino: dati.padrino, pubblicazione: dati.pubblicazione, compleanno: dati.compleanno, salute: dati.salute },
        scansione: scansione.buffer,
      },
      autore.id,
    );
  }

  @Get("moduli-consenso/:moduloId/scansione")
  @ApiOperation({ summary: "Scansione del modulo firmato: solo amministratore (dato sensibile)" })
  async scansione(@IdentitaCorrente() autore: Identita, @Param("moduloId", ID) moduloId: string): Promise<StreamableFile> {
    const { contenuto, tipo } = await this.famiglie.scansioneModulo(moduloId, autore.id);
    return new StreamableFile(contenuto, { type: tipo.mime, disposition: `inline; filename="modulo-consenso.${tipo.estensione}"` });
  }

  @Post(":id/revoche")
  @ApiOperation({ summary: "La famiglia revoca uno scopo: effetto immediato (FR-CON-01)" })
  revoca(@IdentitaCorrente() autore: Identita, @Param("id", ID) id: string, @Body() dati: RevocaDto) {
    return this.famiglie.revoca(id, dati.scopo, new Date(), autore.id);
  }
}
