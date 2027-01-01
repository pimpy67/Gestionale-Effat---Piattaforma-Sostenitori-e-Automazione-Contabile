import { Controller, Delete, Get, HttpCode, Post } from "@nestjs/common";
import { ApiBearerAuth, ApiCreatedResponse, ApiNoContentResponse, ApiOkResponse, ApiOperation, ApiProperty, ApiTags } from "@nestjs/swagger";
import { IdentitaCorrente, Ruoli } from "../../../comune/sicurezza/decoratori";
import type { Identita } from "../../../comune/sicurezza/identita";
import { ServizioLinkVetrina } from "../applicazione/servizio-link-vetrina";

export class LinkVetrinaRisposta {
  @ApiProperty({ type: String, nullable: true, description: "null se nessun link è attivo" }) scadeIl!: string | null;
}
export class LinkVetrinaCreatoRisposta {
  @ApiProperty({ description: "Si vede solo adesso: nel database resta l'impronta" }) indirizzo!: string;
  @ApiProperty() scadeIl!: string;
}

// Il link diretto alla vetrina, senza email (FR-REG-08, AMM-08).
@ApiTags("impostazioni")
@ApiBearerAuth()
@Ruoli("amministratore")
@Controller("impostazioni/link-vetrina")
export class LinkVetrinaController {
  constructor(private readonly servizio: ServizioLinkVetrina) {}

  @Get()
  @ApiOperation({ summary: "Dice se c'è un link attivo e quando scade" })
  @ApiOkResponse({ type: LinkVetrinaRisposta })
  async leggi(): Promise<LinkVetrinaRisposta> {
    return { scadeIl: (await this.servizio.scadenza())?.toISOString() ?? null };
  }

  @Post()
  @ApiOperation({ summary: "Crea il link e spegne quello di prima" })
  @ApiCreatedResponse({ type: LinkVetrinaCreatoRisposta })
  async crea(@IdentitaCorrente() chi: Identita): Promise<LinkVetrinaCreatoRisposta> {
    const { indirizzo, scadeIl } = await this.servizio.crea(chi.id);
    return { indirizzo, scadeIl: scadeIl.toISOString() };
  }

  @Delete()
  @HttpCode(204)
  @ApiOperation({ summary: "Spegne il link: chi è dentro esce entro 15 minuti" })
  @ApiNoContentResponse()
  spegni(): Promise<void> {
    return this.servizio.spegni();
  }
}
