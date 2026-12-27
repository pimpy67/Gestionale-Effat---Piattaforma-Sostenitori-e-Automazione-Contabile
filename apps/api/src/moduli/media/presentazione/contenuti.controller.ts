import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  UploadedFile,
  UseInterceptors,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { ApiBody, ApiConsumes, ApiCreatedResponse, ApiBearerAuth, ApiOkResponse, ApiOperation, ApiTags } from "@nestjs/swagger";
import { DIMENSIONE_MASSIMA_SCANSIONE } from "../../famiglie/dominio/scansione";
import { IdentitaCorrente, Ruoli } from "../../../comune/sicurezza/decoratori";
import type { Identita } from "../../../comune/sicurezza/identita";
import { ServizioMedia } from "../applicazione/servizio-media";
import { CaricaFotoDto, ContenutoRisposta, ElencoContenutiDto, ElencoContenutiRisposta, ScriviNotiziaDto } from "./dto";

// Foto e contenuti di un bambino, con il codice BAM- (PRD cap. 13, FR-FOTO-01).
@ApiTags("contenuti")
@ApiBearerAuth()
@Controller("bambini")
export class ContenutiController {
  constructor(private readonly servizio: ServizioMedia) {}

  @Get(":codice/contenuti")
  @Ruoli("amministratore", "volontario", "simpatizzante", "sostenitore")
  @ApiOperation({ summary: "Foto (o notizie, con tipo=notizia) del bambino che chi chiama può vedere, paginate." })
  @ApiOkResponse({ type: ElencoContenutiRisposta })
  async elenca(
    @Param("codice") codice: string,
    @Query() parametri: ElencoContenutiDto,
    @IdentitaCorrente() identita: Identita,
  ): Promise<ElencoContenutiRisposta> {
    const pagina = await this.servizio.elencaContenuti(codice, identita.id, parametri.tipo, parametri.page, parametri.pageSize);
    return { ...pagina, items: pagina.items.map(contenutoRisposta) };
  }

  @Post(":codice/notizie")
  @Ruoli("amministratore", "volontario")
  @ApiOperation({ summary: "Scrive una notizia per il padrino: è sempre riservata. Serve il permesso di aggiornare le schede." })
  @ApiCreatedResponse({ type: ContenutoRisposta })
  async scriviNotizia(
    @Param("codice") codice: string,
    @Body() dati: ScriviNotiziaDto,
    @IdentitaCorrente() identita: Identita,
  ): Promise<ContenutoRisposta> {
    return contenutoRisposta(await this.servizio.scriviNotizia(codice, dati.testo, identita.id));
  }

  @Post(":codice/contenuti")
  @Ruoli("amministratore", "volontario")
  @ApiOperation({ summary: "Carica una foto del bambino (JPG o PNG, fino a 10 MB). Serve il permesso di aggiornare le schede." })
  @ApiConsumes("multipart/form-data")
  @ApiBody({
    schema: {
      type: "object",
      required: ["file", "visibilita"],
      properties: {
        file: { type: "string", format: "binary", description: "Foto: JPG o PNG, fino a 10 MB" },
        visibilita: { type: "string", enum: ["pubblica", "riservata"] },
      },
    },
  })
  @ApiCreatedResponse({ type: ContenutoRisposta })
  @UseInterceptors(FileInterceptor("file", { limits: { fileSize: DIMENSIONE_MASSIMA_SCANSIONE, files: 1 } }))
  async carica(
    @Param("codice") codice: string,
    @UploadedFile() file: { buffer: Buffer } | undefined,
    @Body() dati: CaricaFotoDto,
    @IdentitaCorrente() identita: Identita,
  ): Promise<ContenutoRisposta> {
    if (!file) throw new BadRequestException("Manca la foto.");
    return contenutoRisposta(await this.servizio.caricaFile(codice, file.buffer, "foto", dati.visibilita, identita.id));
  }

  @Post(":codice/pagelle")
  @Ruoli("amministratore", "volontario")
  @ApiOperation({ summary: "Carica la pagella del bambino (PDF, JPG o PNG, fino a 10 MB). È sempre riservata al padrino." })
  @ApiConsumes("multipart/form-data")
  @ApiBody({
    schema: {
      type: "object",
      required: ["file"],
      properties: { file: { type: "string", format: "binary", description: "Pagella: PDF, JPG o PNG, fino a 10 MB" } },
    },
  })
  @ApiCreatedResponse({ type: ContenutoRisposta })
  @UseInterceptors(FileInterceptor("file", { limits: { fileSize: DIMENSIONE_MASSIMA_SCANSIONE, files: 1 } }))
  async caricaPagella(
    @Param("codice") codice: string,
    @UploadedFile() file: { buffer: Buffer } | undefined,
    @IdentitaCorrente() identita: Identita,
  ): Promise<ContenutoRisposta> {
    if (!file) throw new BadRequestException("Manca la pagella.");
    return contenutoRisposta(await this.servizio.caricaFile(codice, file.buffer, "pagella", "riservata", identita.id));
  }
}

function contenutoRisposta(riga: {
  id: string;
  tipo: string;
  visibilita: string;
  nascosto: boolean;
  ordine: number;
  creato_il: Date;
  testo_referente: string | null;
}): ContenutoRisposta {
  return {
    id: riga.id,
    tipo: riga.tipo,
    visibilita: riga.visibilita,
    nascosto: riga.nascosto,
    ordine: riga.ordine,
    testo: riga.testo_referente,
    creatoIl: riga.creato_il.toISOString(),
  };
}
