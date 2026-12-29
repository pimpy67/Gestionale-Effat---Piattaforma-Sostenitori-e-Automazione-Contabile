import { Body, Controller, ForbiddenException, Get, NotFoundException, Param, Patch, Query } from "@nestjs/common";
import { ApiBearerAuth, ApiForbiddenResponse, ApiNotFoundResponse, ApiOkResponse, ApiOperation, ApiProperty, ApiPropertyOptional, ApiTags, PickType } from "@nestjs/swagger";
import { Allow, IsOptional, IsString, MaxLength } from "class-validator";
import { ParametriPaginazione } from "../../../comune/paginazione/paginazione";
import { parole } from "../../../comune/ricerca";
import { IdentitaCorrente, Permesso, Ruoli } from "../../../comune/sicurezza/decoratori";
import type { Identita } from "../../../comune/sicurezza/identita";
import { RepositoryImpostazioni } from "../../impostazioni/dati/repository-impostazioni";
import { RepositoryBambini, type BambinoNonSensibile } from "../dati/repository-bambini";
import { anniCompiuti } from "../dominio/eta";
import { oggiInItalia } from "../dominio/uscita";
import { AggiornaBambinoDto } from "./dto";

const ANAGRAFICA = ["nome", "cognome", "dataNascita", "villaggio", "famigliaId"] as const;

export class CercaBambiniDto extends ParametriPaginazione {
  @ApiPropertyOptional({ example: "grace lira", description: "Parole del nome, del villaggio, del codice del bambino o della famiglia" })
  @IsOptional()
  @IsString()
  @MaxLength(100, { message: "Scrivi al massimo 100 caratteri." })
  testo?: string;
}

// L'anagrafica è dichiarata solo per rispondere 403, e non "campo sconosciuto", a chi prova a cambiarla (VOL-02 AC-02).
export class AggiornaSchedaDto extends PickType(AggiornaBambinoDto, ["scuola", "classe", "storia"] as const) {
  @Allow() nome?: unknown;
  @Allow() cognome?: unknown;
  @Allow() dataNascita?: unknown;
  @Allow() villaggio?: unknown;
  @Allow() famigliaId?: unknown;
}

export class SchedaBambinoRisposta {
  @ApiProperty({ type: String, example: "BAM-0215" }) codice!: string;
  @ApiProperty({ type: String }) nome!: string;
  @ApiProperty({ type: String, nullable: true, description: "Per il volontario solo se lo dicono le impostazioni (FR-RUO-04)" }) cognome!: string | null;
  @ApiProperty({ type: Number, example: 8, description: "La data di nascita la vede solo l'amministratore" }) eta!: number;
  @ApiProperty({ type: String }) villaggio!: string;
  @ApiProperty({ type: String }) distretto!: string;
  @ApiProperty({ type: String, nullable: true, example: "FAM-0045" }) codiceFamiglia!: string | null;
  @ApiProperty({ type: String, nullable: true }) scuola!: string | null;
  @ApiProperty({ type: String, nullable: true }) classe!: string | null;
  @ApiProperty({ type: String, nullable: true }) storia!: string | null;
  @ApiProperty({ enum: ["attivo", "uscito"] }) stato!: string;
  @ApiProperty({ type: String, nullable: true, example: "2026-12-20" }) uscitoIl!: string | null;
  @ApiProperty({ type: String, nullable: true }) motivoUscita!: string | null;
}

export class ElencoSchedeRisposta {
  @ApiProperty({ type: [SchedaBambinoRisposta] }) items!: SchedaBambinoRisposta[];
  @ApiProperty() page!: number;
  @ApiProperty() pageSize!: number;
  @ApiProperty() totalItems!: number;
}

// Le schede dei bambini per i volontari (VOL-02, FR-RUO-01): tutti le leggono, chi è abilitato le aggiorna.
// L'anagrafica completa e i consensi restano in /famiglie, solo per l'amministratore.
@ApiTags("bambini")
@ApiBearerAuth()
@Ruoli("amministratore", "volontario")
@Controller("bambini")
export class BambiniController {
  constructor(
    private readonly repository: RepositoryBambini,
    private readonly impostazioni: RepositoryImpostazioni,
  ) {}

  private vedeCognome = async (chi: Identita) => chi.ruoli.includes("amministratore") || (await this.impostazioni.leggi()).cognomeAlVolontario;

  @Get()
  @ApiOperation({ summary: "Cerca i bambini per nome, villaggio, codice o codice della famiglia, senza dati sensibili" })
  @ApiOkResponse({ type: ElencoSchedeRisposta })
  async elenca(@IdentitaCorrente() chi: Identita, @Query() { testo, page, pageSize }: CercaBambiniDto): Promise<ElencoSchedeRisposta> {
    const { righe, totale } = await this.repository.elenca(await this.vedeCognome(chi), parole(testo ?? ""), page, pageSize);
    return { items: righe.map(schedaRisposta), page, pageSize, totalItems: totale };
  }

  @Get(":codice")
  @ApiOperation({ summary: "Scheda del bambino, senza dati sensibili" })
  @ApiOkResponse({ type: SchedaBambinoRisposta })
  @ApiNotFoundResponse()
  async scheda(@IdentitaCorrente() chi: Identita, @Param("codice") codice: string): Promise<SchedaBambinoRisposta> {
    return risposta(await this.repository.leggi(await this.vedeCognome(chi), codice, chi.id));
  }

  @Patch(":codice")
  @Permesso("aggiorna_schede")
  @ApiOperation({ summary: "Aggiorna scuola, classe e storia; null svuota il campo" })
  @ApiOkResponse({ type: SchedaBambinoRisposta })
  @ApiForbiddenResponse({ description: "Volontario non abilitato, oppure dati dell'anagrafica (VOL-02 AC-02)" })
  @ApiNotFoundResponse()
  async aggiorna(@IdentitaCorrente() chi: Identita, @Param("codice") codice: string, @Body() dati: AggiornaSchedaDto): Promise<SchedaBambinoRisposta> {
    if (ANAGRAFICA.some((campo) => dati[campo] !== undefined)) {
      throw new ForbiddenException("Nome, data di nascita, villaggio e famiglia li cambia solo l'amministratore, dalla scheda della famiglia.");
    }
    const { scuola, classe, storia } = dati;
    return risposta(await this.repository.aggiorna(await this.vedeCognome(chi), codice, { scuola, classe, storia }, chi.id));
  }
}

function risposta(bambino: BambinoNonSensibile | null): SchedaBambinoRisposta {
  if (!bambino) throw new NotFoundException("Bambino non trovato.");
  return schedaRisposta(bambino);
}

function schedaRisposta(b: BambinoNonSensibile): SchedaBambinoRisposta {
  return {
    codice: b.codice!, // l'elenco e la scheda partono sempre dal codice
    nome: b.nome,
    cognome: b.cognome ?? null,
    eta: anniCompiuti(b.data_nascita.toISOString().slice(0, 10), oggiInItalia(new Date())),
    villaggio: b.villaggio,
    distretto: b.famiglia.distretto,
    codiceFamiglia: b.famiglia.codice,
    scuola: b.scuola,
    classe: b.classe,
    storia: b.storia,
    stato: b.stato,
    uscitoIl: b.uscito_il?.toISOString().slice(0, 10) ?? null,
    motivoUscita: b.motivo_uscita,
  };
}
