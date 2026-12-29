import { BadRequestException, Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post, Query, StreamableFile, UploadedFile, UseInterceptors } from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { ApiBadRequestResponse, ApiBearerAuth, ApiBody, ApiConflictResponse, ApiConsumes, ApiCreatedResponse, ApiNotFoundResponse, ApiOkResponse, ApiOperation, ApiTags } from "@nestjs/swagger";
import { fileCsv, giornoCsv, RispostaCsv } from "../../../comune/elenchi/file-csv";
import { fraIstanti } from "../../../comune/elenchi/periodo";
import { parole } from "../../../comune/ricerca";
import { IdentitaCorrente, Permesso, Ruoli } from "../../../comune/sicurezza/decoratori";
import type { Identita } from "../../../comune/sicurezza/identita";
import { DIMENSIONE_MASSIMA_SCANSIONE } from "../../famiglie/dominio/scansione";
import { ServizioInterventi } from "../applicazione/servizio-interventi";
import { RepositoryInterventi } from "../dati/repository-interventi";
import { CercaInterventiDto, interventoRiga, interventoRisposta, InterventoRisposta, interventoSostenuto, InterventoSostenutoRisposta, NascondiProvaDto, PaginaInterventiRisposta, StatoInterventoDto } from "./dto";

const ID = new ParseUUIDPipe();

// Interventi e prove di realizzazione (VOL-01, FR-INT-03): amministratore e volontario abilitato a caricare le prove.
@ApiTags("interventi")
@ApiBearerAuth()
@Controller()
export class InterventiController {
  constructor(
    private readonly servizio: ServizioInterventi,
    private readonly repository: RepositoryInterventi,
  ) {}

  @Get("interventi")
  @Permesso("carica_prove")
  @ApiOperation({ summary: "Gli aiuti pagati, con le prove che mancano: prima i più vecchi" })
  @ApiOkResponse({ type: PaginaInterventiRisposta })
  async elenca(@Query() { mostra, testo, page, pageSize, dal, al }: CercaInterventiDto): Promise<PaginaInterventiRisposta> {
    const { totale, righe } = await this.repository.elenca(mostra === "rendicontati", parole(testo ?? ""), fraIstanti(dal, al), page, pageSize);
    return { items: righe.map(interventoRiga), page, pageSize, totalItems: totale };
  }

  @Get("interventi/csv")
  @Ruoli("amministratore")
  @ApiOperation({ summary: "Lo stesso elenco, intero, in un file CSV per Excel (FR-REP-01)" })
  @RispostaCsv()
  async csv(@Query() { mostra, testo, dal, al }: CercaInterventiDto): Promise<StreamableFile> {
    const periodo = fraIstanti(dal, al);
    return fileCsv(
      "aiuti",
      ["Tipo", "Titolo", "Per", "Villaggio", "Dal", "Stato", "Prove mancanti"],
      (pagina, quante) => this.repository.elenca(mostra === "rendicontati", parole(testo ?? ""), periodo, pagina, quante),
      (r) => {
        const i = interventoRiga(r);
        return [i.categoria, i.titolo, i.beneficiario, i.villaggio, giornoCsv(i.dal), i.stato, i.proveMancanti.join(", ")];
      },
    );
  }

  @Get("interventi/:id")
  @Permesso("carica_prove")
  @ApiOperation({ summary: "Un intervento con la sua checklist" })
  @ApiOkResponse({ type: InterventoRisposta })
  @ApiNotFoundResponse()
  async leggi(@Param("id", ID) id: string): Promise<InterventoRisposta> {
    return interventoRisposta(await this.servizio.trova(id));
  }

  @Patch("interventi/:id")
  @Permesso("carica_prove")
  @ApiOperation({ summary: "Segna a che punto è l'aiuto, finché non è rendicontato" })
  @ApiOkResponse({ type: InterventoRisposta })
  @ApiNotFoundResponse()
  @ApiConflictResponse({ description: "Già rendicontato" })
  async stato(@IdentitaCorrente() chi: Identita, @Param("id", ID) id: string, @Body() { stato }: StatoInterventoDto): Promise<InterventoRisposta> {
    return interventoRisposta(await this.servizio.cambiaStato(id, stato, chi.id));
  }

  @Post("interventi/:id/prove/:provaId/file")
  @Permesso("carica_prove")
  @ApiOperation({ summary: "Carica una foto o un PDF per una voce della checklist (AC-01, AC-02)" })
  @ApiConsumes("multipart/form-data")
  @ApiBody({ schema: { type: "object", required: ["file"], properties: { file: { type: "string", format: "binary", description: "JPG, PNG o PDF, fino a 10 MB" } } } })
  @ApiCreatedResponse({ type: InterventoRisposta })
  @ApiBadRequestResponse()
  @ApiNotFoundResponse()
  @UseInterceptors(FileInterceptor("file", { limits: { fileSize: DIMENSIONE_MASSIMA_SCANSIONE, files: 1 } }))
  async carica(@IdentitaCorrente() chi: Identita, @Param("id", ID) id: string, @Param("provaId", ID) provaId: string, @UploadedFile() file?: { buffer: Buffer }): Promise<InterventoRisposta> {
    if (!file) throw new BadRequestException("Manca il file.");
    return interventoRisposta(await this.servizio.caricaProva(id, provaId, file.buffer, chi.id));
  }

  @Patch("interventi/:id/file/:fileId")
  @Ruoli("amministratore")
  @ApiOperation({ summary: "Nasconde una prova caricata per errore, o la mostra di nuovo (AC-07)" })
  @ApiOkResponse({ type: InterventoRisposta })
  @ApiNotFoundResponse()
  async nascondi(@IdentitaCorrente() chi: Identita, @Param("id", ID) id: string, @Param("fileId", ID) fileId: string, @Body() { nascosto }: NascondiProvaDto): Promise<InterventoRisposta> {
    return interventoRisposta(await this.servizio.nascondi(id, fileId, nascosto, chi.id));
  }

  @Delete("interventi/:id/file/:fileId")
  @Ruoli("amministratore")
  @ApiOperation({ summary: "Elimina una prova caricata per errore (AC-07)" })
  @ApiOkResponse({ type: InterventoRisposta })
  @ApiNotFoundResponse()
  async elimina(@IdentitaCorrente() chi: Identita, @Param("id", ID) id: string, @Param("fileId", ID) fileId: string): Promise<InterventoRisposta> {
    return interventoRisposta(await this.servizio.elimina(id, fileId, chi.id));
  }

  @Get("me/interventi/:id")
  @Ruoli("simpatizzante", "sostenitore")
  @ApiOperation({ summary: "Un aiuto che ho sostenuto, con le prove (SOS-07 AC-02)" })
  @ApiOkResponse({ type: InterventoSostenutoRisposta })
  @ApiNotFoundResponse({ description: "Non esiste, o non l'ho sostenuto io" })
  async mio(@IdentitaCorrente() chi: Identita, @Param("id", ID) id: string): Promise<InterventoSostenutoRisposta> {
    return interventoSostenuto(await this.servizio.mio(id, chi.id));
  }
}
