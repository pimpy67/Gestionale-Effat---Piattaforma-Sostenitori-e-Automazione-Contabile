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
import { ParametriPaginazione } from "../../../comune/paginazione/paginazione";
import { ServizioMedia } from "../applicazione/servizio-media";
import { CaricaFotoDto, ContenutoRisposta, ElencoContenutiRisposta } from "./dto";

// Foto e contenuti di un bambino, con il codice BAM- (PRD cap. 13, FR-FOTO-01).
@ApiTags("contenuti")
@ApiBearerAuth()
@Controller("bambini")
export class ContenutiController {
  constructor(private readonly servizio: ServizioMedia) {}

  @Get(":codice/contenuti")
  @Ruoli("amministratore", "volontario", "sostenitore")
  @ApiOperation({ summary: "Foto del bambino che chi chiama può vedere, paginate. L'ordine è quello assegnato, poi la data." })
  @ApiOkResponse({ type: ElencoContenutiRisposta })
  async elenca(
    @Param("codice") codice: string,
    @Query() parametri: ParametriPaginazione,
    @IdentitaCorrente() identita: Identita,
  ): Promise<ElencoContenutiRisposta> {
    // Il campo sort non è ancora supportato su questo elenco: l'ordine è fisso.
    const pagina = await this.servizio.elencaFoto(codice, identita.id, parametri.page, parametri.pageSize);
    return { ...pagina, items: pagina.items.map(contenutoRisposta) };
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
    return contenutoRisposta(await this.servizio.caricaFoto(codice, file.buffer, dati.visibilita, identita.id));
  }
}

function contenutoRisposta(riga: { id: string; tipo: string; visibilita: string; nascosto: boolean; ordine: number; creato_il: Date }): ContenutoRisposta {
  return {
    id: riga.id,
    tipo: riga.tipo,
    visibilita: riga.visibilita,
    nascosto: riga.nascosto,
    ordine: riga.ordine,
    creatoIl: riga.creato_il.toISOString(),
  };
}
