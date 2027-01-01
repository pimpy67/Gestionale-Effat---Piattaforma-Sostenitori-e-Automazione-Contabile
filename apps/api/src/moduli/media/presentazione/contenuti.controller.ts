import {
  BadRequestException,
  Body,
  Controller,
  Get,
  NotFoundException,
  Param,
  ParseUUIDPipe,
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
import { ParametriPaginazione } from "../../../comune/paginazione/paginazione";
import { type DatiPagella, totale } from "../dominio/pagella";
import { CaricaFotoDto, ContenutoRisposta, DataContenutoDto, ElencoContenutiDto, ElencoContenutiRisposta, ScriviNotiziaDto } from "./dto";

const CAMPO_DATA = { type: "string", format: "date", description: "A quando si riferisce; senza, il giorno del caricamento (FR-FOTO-02)" };

const CORPO_FOTO = {
  schema: {
    type: "object",
    required: ["file", "visibilita"],
    properties: {
      file: { type: "string", format: "binary", description: "Foto: JPG o PNG, fino a 10 MB" },
      visibilita: { type: "string", enum: ["pubblica", "riservata"] },
      data: CAMPO_DATA,
    },
  },
};

const ID_FAMIGLIA = new ParseUUIDPipe({ exceptionFactory: () => new NotFoundException("Famiglia non trovata.") });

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
    const pagina = await this.servizio.elencaContenuti(codice, identita.id, parametri.tipo, parametri.page, parametri.pageSize, parametri.gestione);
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
    return contenutoRisposta(await this.servizio.scriviNotizia(codice, dati.testo, identita.id, dati.data));
  }

  @Post(":codice/contenuti")
  @Ruoli("amministratore", "volontario")
  @ApiOperation({ summary: "Carica una foto del bambino (JPG o PNG, fino a 10 MB). Serve il permesso di aggiornare le schede." })
  @ApiConsumes("multipart/form-data")
  @ApiBody(CORPO_FOTO)
  @ApiCreatedResponse({ type: ContenutoRisposta })
  @UseInterceptors(FileInterceptor("file", { limits: { fileSize: DIMENSIONE_MASSIMA_SCANSIONE, files: 1 } }))
  async carica(
    @Param("codice") codice: string,
    @UploadedFile() file: { buffer: Buffer } | undefined,
    @Body() dati: CaricaFotoDto,
    @IdentitaCorrente() identita: Identita,
  ): Promise<ContenutoRisposta> {
    if (!file) throw new BadRequestException("Manca la foto.");
    return contenutoRisposta(await this.servizio.caricaFile(codice, file.buffer, "foto", dati.visibilita, identita.id, dati.data));
  }

  @Post(":codice/pagelle")
  @Ruoli("amministratore", "volontario")
  @ApiOperation({ summary: "Carica la pagella del bambino (PDF, JPG o PNG, fino a 10 MB). È sempre riservata al padrino." })
  @ApiConsumes("multipart/form-data")
  @ApiBody({
    schema: {
      type: "object",
      required: ["file"],
      properties: { file: { type: "string", format: "binary", description: "Pagella: PDF, JPG o PNG, fino a 10 MB" }, data: CAMPO_DATA },
    },
  })
  @ApiCreatedResponse({ type: ContenutoRisposta })
  @UseInterceptors(FileInterceptor("file", { limits: { fileSize: DIMENSIONE_MASSIMA_SCANSIONE, files: 1 } }))
  async caricaPagella(
    @Param("codice") codice: string,
    @UploadedFile() file: { buffer: Buffer } | undefined,
    @Body() dati: DataContenutoDto,
    @IdentitaCorrente() identita: Identita,
  ): Promise<ContenutoRisposta> {
    if (!file) throw new BadRequestException("Manca la pagella.");
    return contenutoRisposta(await this.servizio.caricaFile(codice, file.buffer, "pagella", "riservata", identita.id, dati.data));
  }
}

// Foto di una famiglia, per esempio la casa da costruire (cap. 12: un contenuto è di un bambino oppure di una famiglia).
// Come il resto della scheda famiglia: solo l'amministratore (FR-RUO-02).
@ApiTags("contenuti")
@ApiBearerAuth()
@Ruoli("amministratore")
@Controller("famiglie")
export class FotoFamigliaController {
  constructor(private readonly servizio: ServizioMedia) {}

  @Get(":id/contenuti")
  @ApiOperation({ summary: "Foto della famiglia, anche nascoste o senza consenso, paginate." })
  @ApiOkResponse({ type: ElencoContenutiRisposta })
  async elenca(@Param("id", ID_FAMIGLIA) id: string, @Query() { page, pageSize }: ParametriPaginazione, @IdentitaCorrente() identita: Identita): Promise<ElencoContenutiRisposta> {
    const pagina = await this.servizio.elencaFotoFamiglia(id, identita.id, page, pageSize);
    return { ...pagina, items: pagina.items.map(contenutoRisposta) };
  }

  @Post(":id/contenuti")
  @ApiOperation({ summary: "Carica una foto della famiglia (JPG o PNG, fino a 10 MB)." })
  @ApiConsumes("multipart/form-data")
  @ApiBody(CORPO_FOTO)
  @ApiCreatedResponse({ type: ContenutoRisposta })
  @UseInterceptors(FileInterceptor("file", { limits: { fileSize: DIMENSIONE_MASSIMA_SCANSIONE, files: 1 } }))
  async carica(@Param("id", ID_FAMIGLIA) id: string, @UploadedFile() file: { buffer: Buffer } | undefined, @Body() dati: CaricaFotoDto, @IdentitaCorrente() identita: Identita): Promise<ContenutoRisposta> {
    if (!file) throw new BadRequestException("Manca la foto.");
    return contenutoRisposta(await this.servizio.caricaFotoFamiglia(id, file.buffer, dati.visibilita, identita.id, dati.data));
  }
}

function contenutoRisposta(riga: {
  conConsenso: boolean;
  prova_id: string | null;
  id: string;
  tipo: string;
  visibilita: string;
  nascosto: boolean;
  ordine: number;
  creato_il: Date;
  data: Date;
  pagella: (DatiPagella & { id: string }) | null;
  testo_referente: string | null;
}): ContenutoRisposta {
  return {
    id: riga.id,
    tipo: riga.tipo,
    visibilita: riga.visibilita,
    nascosto: riga.nascosto,
    conConsenso: riga.conConsenso,
    prova: riga.prova_id !== null,
    ordine: riga.ordine,
    testo: riga.testo_referente,
    data: riga.data.toISOString().slice(0, 10),
    pagella: riga.pagella && pagellaRisposta(riga.pagella),
    creatoIl: riga.creato_il.toISOString(),
  };
}

function pagellaRisposta({ anno, trimestre, classe, posizione, alunni, commento, voti }: DatiPagella) {
  return { anno, trimestre, classe, posizione, alunni, commento, voti: voti.map(({ materia, voto, massimo }) => ({ materia, voto, massimo })), totale: totale(voti) };
}
