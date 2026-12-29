import { Controller, Get, NotFoundException, Param, Query, StreamableFile } from "@nestjs/common";
import { ApiBearerAuth, ApiNotFoundResponse, ApiOkResponse, ApiOperation, ApiParam, ApiProduces, ApiTags } from "@nestjs/swagger";
import { ErroreValidazione } from "../../../comune/errori/errore-validazione";
import { Orologio } from "../../../comune/orologio/orologio";
import { salto } from "../../../comune/paginazione/paginazione";
import { IdentitaCorrente, Ruoli } from "../../../comune/sicurezza/decoratori";
import type { Identita } from "../../../comune/sicurezza/identita";
import { oggiInItalia } from "../../famiglie/dominio/uscita";
import { type Filtri, RepositoryVista, type Voce, VOCI } from "../dati/repository-vista";
import { inCsv } from "../dominio/csv";
import { estrattoAtteso, leggiPeriodo } from "../dominio/periodo";
import { ElencoVoceDto, PaginaVoceRisposta, PeriodoDto, ScadenzeRisposta, VistaInsiemeRisposta } from "./dto";

const MASSIMO_RIGHE_CSV = 50_000;

// La vista d'insieme (AMM-07, FR-DASH-01): numeri in tempo reale, ognuno con il suo elenco.
@ApiTags("vista-insieme")
@ApiBearerAuth()
@Controller("vista-insieme")
export class VistaInsiemeController {
  constructor(
    private readonly repository: RepositoryVista,
    private readonly orologio: Orologio,
  ) {}

  @Get()
  @Ruoli("amministratore", "volontario")
  @ApiOperation({ summary: "Tutti i numeri; il volontario vede solo quelli operativi, senza importi (AC-01, AC-06)" })
  @ApiOkResponse({ type: VistaInsiemeRisposta })
  async numeri(@IdentitaCorrente() chi: Identita, @Query() { dal, al }: PeriodoDto): Promise<VistaInsiemeRisposta> {
    const filtri = this.filtri(dal, al);
    const [numeri, interventiPerTipo] = await Promise.all([this.repository.numeri(filtri, !chi.ruoli.includes("amministratore")), this.repository.interventiPerTipo()]);
    return { ...filtri.periodo, numeri, interventiPerTipo };
  }

  @Get(":voce")
  @Ruoli("amministratore")
  @ApiOperation({ summary: "L'elenco che sta dietro a un numero" })
  @ApiParam({ name: "voce", enum: VOCI })
  @ApiOkResponse({ type: PaginaVoceRisposta })
  @ApiNotFoundResponse()
  async elenco(@Param("voce") voce: string, @Query() parametri: ElencoVoceDto): Promise<PaginaVoceRisposta> {
    const { page, pageSize, dal, al, categoriaId } = parametri;
    const { totale, righe } = await this.repository.elenco(leggiVoce(voce), { ...this.filtri(dal, al), categoriaId }, salto(parametri), pageSize);
    return { items: righe.map((r) => ({ ...r, data: r.data?.toISOString() ?? null })), page, pageSize, totalItems: totale };
  }

  @Get(":voce/csv")
  @Ruoli("amministratore")
  @ApiOperation({ summary: "Lo stesso elenco, intero, in un file CSV per Excel (AC-05, FR-REP-01)" })
  @ApiParam({ name: "voce", enum: VOCI })
  @ApiProduces("text/csv")
  @ApiOkResponse({ schema: { type: "string", format: "binary" } })
  @ApiNotFoundResponse()
  async csv(@Param("voce") nome: string, @Query() { dal, al, categoriaId }: ElencoVoceDto): Promise<StreamableFile> {
    const voce = leggiVoce(nome);
    const { righe } = await this.repository.elenco(voce, { ...this.filtri(dal, al), categoriaId }, 0, MASSIMO_RIGHE_CSV);
    const testo = inCsv([
      ["Nome", "Dettaglio", "Data", "Importo in euro"],
      ...righe.map((r) => [r.titolo, r.dettaglio, r.data && oggiInItalia(r.data).split("-").reverse().join("/"), r.importoCentesimi === null ? null : (r.importoCentesimi / 100).toFixed(2).replace(".", ",")]),
    ]);
    return new StreamableFile(Buffer.from(testo, "utf8"), { type: "text/csv; charset=utf-8", disposition: `attachment; filename="${voce}.csv"` });
  }

  private filtri(dal?: string, al?: string): Filtri {
    const adesso = this.orologio.adesso();
    const periodo = leggiPeriodo(dal, al, adesso);
    if (typeof periodo === "string") throw new ErroreValidazione([{ campo: "dal", messaggio: periodo }]);
    return { periodo, adesso };
  }
}

// Le date da rispettare in un solo punto (AMM-05 AC-09, FR-REP-01). Gli elenchi sono quelli della vista d'insieme.
@ApiTags("vista-insieme")
@ApiBearerAuth()
@Controller("scadenze")
export class ScadenzeController {
  constructor(
    private readonly repository: RepositoryVista,
    private readonly orologio: Orologio,
  ) {}

  @Get()
  @Ruoli("amministratore")
  @ApiOperation({ summary: "Estratto conto da importare e, per ogni scadenza, quante sono e la prima" })
  @ApiOkResponse({ type: ScadenzeRisposta })
  async elenca(): Promise<ScadenzeRisposta> {
    const adesso = this.orologio.adesso();
    const oggi = oggiInItalia(adesso);
    const { mese, ultimoGiorno, entro } = estrattoAtteso(oggi);
    const [importato, scadenze] = await Promise.all([this.repository.estrattoImportato(ultimoGiorno), this.repository.scadenze({ adesso, periodo: { dal: oggi, al: oggi } })]);
    return { estratto: { mese, entro, importato, inRitardo: !importato && oggi > entro }, scadenze: scadenze.map((s) => ({ ...s, prima: s.prima?.toISOString() ?? null })) };
  }
}

function leggiVoce(voce: string): Voce {
  const trovata = VOCI.find((v) => v === voce);
  if (!trovata) throw new NotFoundException("Questo elenco non esiste.");
  return trovata;
}
