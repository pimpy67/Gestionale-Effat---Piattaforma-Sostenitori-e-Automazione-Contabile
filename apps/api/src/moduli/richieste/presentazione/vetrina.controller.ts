import { Controller, Get, NotFoundException, Param, Query } from "@nestjs/common";
import { ApiBearerAuth, ApiNotFoundResponse, ApiOkResponse, ApiOperation, ApiProperty, ApiPropertyOptional, ApiTags } from "@nestjs/swagger";
import { Type } from "class-transformer";
import { IsInt, IsOptional, IsUUID, Max, Min } from "class-validator";
import { ParametriPaginazione } from "../../../comune/paginazione/paginazione";
import { comeModulo } from "../../famiglie/dati/repository-famiglie";
import { consensiEffettivi, moduloCorrente } from "../../famiglie/dominio/consensi";
import { oggiInItalia } from "../../famiglie/dominio/uscita";
import { RepositoryImpostazioni } from "../../impostazioni/dati/repository-impostazioni";
import { RepositoryVetrina, type RichiestaInVetrina } from "../dati/repository-vetrina";
import { anniCompiuti } from "../../famiglie/dominio/eta";
import { contenutiVisibili, sostenuteDal } from "../dominio/vetrina";
import { CategoriaBreveRisposta } from "./dto";

export class FiltriVetrinaDto extends ParametriPaginazione {
  @ApiPropertyOptional({ description: "Solo le richieste di questa categoria" })
  @IsOptional()
  @IsUUID(undefined, { message: "La categoria non è valida." })
  categoriaId?: string;

  @ApiPropertyOptional({ type: Number, example: 200, description: "Costo massimo, in euro" })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: "Il costo massimo è un numero intero di euro." })
  @Min(1, { message: "Il costo massimo è almeno 1 euro." })
  @Max(20_000_000, { message: "Il costo massimo è troppo alto." })
  costoMax?: number;
}

export class RichiestaVetrinaRisposta {
  @ApiProperty({ type: String, example: "RIC-0042" }) codice!: string;
  @ApiProperty({ type: Boolean, description: "Già sostenuta da qualcuno: non si può più scegliere (FR-CAR-01)" }) sostenuta!: boolean;
  @ApiProperty({ type: String, nullable: true, example: "Grace", description: "Nome del bambino; null se la richiesta è per una famiglia" }) nome!: string | null;
  @ApiProperty({ type: Number, nullable: true, example: 7 }) eta!: number | null;
  @ApiProperty({ type: String, nullable: true, description: "null senza il consenso alla pubblicazione (FR-CON-01)" }) titolo!: string | null;
  @ApiProperty({ type: String, nullable: true, description: "null senza il consenso alla pubblicazione (FR-CON-01)" }) storia!: string | null;
  @ApiProperty({ type: Number }) costoCentesimi!: number;
  @ApiProperty({ type: CategoriaBreveRisposta }) categoria!: CategoriaBreveRisposta;
  @ApiProperty({ type: [String], description: "Id delle foto, la prima è la copertina; si aprono con /media/{id}" }) fotoIds!: string[];
}

export class ElencoVetrinaRisposta {
  @ApiProperty({ type: [RichiestaVetrinaRisposta] }) items!: RichiestaVetrinaRisposta[];
  @ApiProperty() page!: number;
  @ApiProperty() pageSize!: number;
  @ApiProperty() totalItems!: number;
}

// La vetrina (SOS-03, FR-SOS-02): la vede chiunque sia entrato, ospiti compresi, con i soli dati pubblici.
@ApiTags("vetrina")
@ApiBearerAuth()
@Controller("richieste/vetrina")
export class VetrinaController {
  constructor(
    private readonly repository: RepositoryVetrina,
    private readonly impostazioni: RepositoryImpostazioni,
  ) {}

  private dal = async (adesso: Date) => sostenuteDal(adesso, (await this.impostazioni.leggi()).giorniSostenute);

  @Get()
  @ApiOperation({ summary: "Richieste aperte, e sostenute da poco, filtrate per tipo e costo" })
  @ApiOkResponse({ type: ElencoVetrinaRisposta })
  async elenca(@Query() { categoriaId, costoMax, page, pageSize }: FiltriVetrinaDto): Promise<ElencoVetrinaRisposta> {
    const adesso = new Date();
    const filtri = { categoriaId, costoMassimoCentesimi: costoMax === undefined ? undefined : costoMax * 100 };
    const { righe, totale } = await this.repository.elenca(filtri, await this.dal(adesso), page, pageSize);
    return { items: righe.map((r) => vetrinaRisposta(r, adesso)), page, pageSize, totalItems: totale };
  }

  @Get(":codice")
  @ApiOperation({ summary: "Una richiesta in vetrina, dal suo codice" })
  @ApiOkResponse({ type: RichiestaVetrinaRisposta })
  @ApiNotFoundResponse({ description: "Non esiste, oppure non è (più) in vetrina" })
  async trova(@Param("codice") codice: string): Promise<RichiestaVetrinaRisposta> {
    const adesso = new Date();
    const richiesta = await this.repository.trova(codice, await this.dal(adesso));
    if (!richiesta) throw new NotFoundException("Questa richiesta non è più nella vetrina.");
    return vetrinaRisposta(richiesta, adesso);
  }
}

export function vetrinaRisposta(r: RichiestaInVetrina, adesso: Date): RichiestaVetrinaRisposta {
  const moduli = (r.bambino?.famiglia ?? r.famiglia!).moduli_consenso;
  const { pubblicazione } = consensiEffettivi(moduloCorrente(moduli.map(comeModulo)));
  return {
    codice: r.codice!, // c'è sempre dopo l'approvazione
    sostenuta: r.stato === "sostenuta",
    nome: r.bambino?.nome ?? null,
    eta: r.bambino ? anniCompiuti(r.bambino.data_nascita.toISOString().slice(0, 10), oggiInItalia(adesso)) : null,
    ...contenutiVisibili({ titolo: r.titolo, storia: r.storia, fotoIds: r.foto.map((f) => f.contenuto_id) }, pubblicazione),
    costoCentesimi: r.costo_centesimi,
    categoria: r.categoria,
  };
}
