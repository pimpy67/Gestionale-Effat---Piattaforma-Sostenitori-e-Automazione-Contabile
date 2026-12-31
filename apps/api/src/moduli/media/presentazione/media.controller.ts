import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Patch, Query, Res, StreamableFile } from "@nestjs/common";
import { ApiBearerAuth, ApiNoContentResponse, ApiNotFoundResponse, ApiOkResponse, ApiOperation, ApiProduces, ApiTags } from "@nestjs/swagger";
import type { Response } from "express";
import { IdentitaCorrente, Pubblica, Ruoli } from "../../../comune/sicurezza/decoratori";
import type { Identita } from "../../../comune/sicurezza/identita";
import { ServizioMedia } from "../applicazione/servizio-media";
import { FileMediaDto, LinkMediaRisposta, NascondiContenutoDto } from "./dto";

// Le foto dei minori non sono mai pubbliche: si vedono solo con un link firmato (NFR-08).
@ApiTags("media")
@Controller("media")
export class MediaController {
  constructor(private readonly servizio: ServizioMedia) {}

  @Get(":id")
  @ApiBearerAuth()
  @ApiOperation({ summary: "Link firmato a una foto, valido 10 minuti (NFR-08)." })
  @ApiOkResponse({ type: LinkMediaRisposta })
  link(@Param("id", ParseUUIDPipe) id: string, @IdentitaCorrente() identita: Identita): Promise<LinkMediaRisposta> {
    return this.servizio.linkFirmato(id, identita.id, new Date());
  }

  @Patch(":id")
  @Ruoli("amministratore")
  @HttpCode(204)
  @ApiBearerAuth()
  @ApiOperation({ summary: "Nasconde una foto, o la mostra di nuovo (FR-FOTO-01)." })
  @ApiNoContentResponse()
  @ApiNotFoundResponse()
  nascondi(@Param("id", ParseUUIDPipe) id: string, @Body() { nascosto }: NascondiContenutoDto, @IdentitaCorrente() identita: Identita): Promise<void> {
    return this.servizio.togli(id, { nascosto }, identita.id);
  }

  @Delete(":id")
  @Ruoli("amministratore")
  @HttpCode(204)
  @ApiBearerAuth()
  @ApiOperation({ summary: "Elimina per sempre una foto, anche dalla vetrina (FR-FOTO-01)." })
  @ApiNoContentResponse()
  @ApiNotFoundResponse()
  elimina(@Param("id", ParseUUIDPipe) id: string, @IdentitaCorrente() identita: Identita): Promise<void> {
    return this.servizio.togli(id, "elimina", identita.id);
  }

  // Route pubblica di proposito: il browser mostra l'immagine senza token, quindi il link firmato fa da credenziale.
  @Get(":id/file")
  @Pubblica()
  @ApiOperation({ summary: "Il file della foto, con un link firmato non scaduto. Solo visualizzazione, mai download." })
  @ApiProduces("image/jpeg", "image/png", "application/pdf")
  async file(
    @Param("id", ParseUUIDPipe) id: string,
    @Query() query: FileMediaDto,
    @Res({ passthrough: true }) risposta: Response,
  ): Promise<StreamableFile> {
    const { contenuto, tipo } = await this.servizio.leggiFile(id, query.chi, query.scadenza, query.firma, new Date());
    risposta.set({ "Cache-Control": "private, no-store", "Content-Disposition": "inline" });
    return new StreamableFile(contenuto, { type: tipo.mime, disposition: "inline" });
  }
}
