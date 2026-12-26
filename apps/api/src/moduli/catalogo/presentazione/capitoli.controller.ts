import { Controller, Get } from "@nestjs/common";
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiTags } from "@nestjs/swagger";
import { Permesso, Ruoli } from "../../../comune/sicurezza/decoratori";
import { ServizioCategorie } from "../applicazione/servizio-categorie";
import { CapitoloRisposta } from "./dto";

// Capitoli di imputazione (PRD cap. 11.1, FR-INT-02): solo lettura e solo il nome, per scegliere quello di una categoria.
@ApiTags("capitoli")
@ApiBearerAuth()
@Controller("capitoli")
export class CapitoliController {
  constructor(private readonly servizio: ServizioCategorie) {}

  @Get()
  @Ruoli("amministratore", "volontario")
  @Permesso("prepara_richieste")
  @ApiOperation({ summary: "Capitoli di imputazione, in ordine di nome." })
  @ApiOkResponse({ type: [CapitoloRisposta] })
  elenca(): Promise<CapitoloRisposta[]> {
    return this.servizio.elencaCapitoli();
  }
}
