import { Controller, Get, NotFoundException, Param, Query, StreamableFile } from "@nestjs/common";
import { ApiBearerAuth, ApiNotFoundResponse, ApiOkResponse, ApiOperation, ApiParam, ApiTags } from "@nestjs/swagger";
import { euroCsv, fileCsv, giornoCsv, RispostaCsv } from "../../../comune/elenchi/file-csv";
import { leggiPeriodo } from "../../../comune/elenchi/periodo";
import { ErroreValidazione } from "../../../comune/errori/errore-validazione";
import { Orologio } from "../../../comune/orologio/orologio";
import { salto } from "../../../comune/paginazione/paginazione";
import { IdentitaCorrente, Ruoli } from "../../../comune/sicurezza/decoratori";
import type { Identita } from "../../../comune/sicurezza/identita";
import { oggiInItalia } from "../../famiglie/dominio/uscita";
import { type Filtri, RepositoryVista, type Riga, type Voce, VOCI } from "../dati/repository-vista";
import { ElencoVoceDto, FlussoRisposta, PaginaVoceRisposta, PeriodoDto, ScadenzeRisposta, VistaInsiemeRisposta } from "./dto";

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
    return { items: righe.map(comeRiga), page, pageSize, totalItems: totale };
  }

  @Get(":voce/csv")
  @Ruoli("amministratore")
  @ApiOperation({ summary: "Lo stesso elenco, intero, in un file CSV per Excel (AC-05, FR-REP-01)" })
  @ApiParam({ name: "voce", enum: VOCI })
  @RispostaCsv()
  @ApiNotFoundResponse()
  async csv(@Param("voce") nome: string, @Query() { dal, al, categoriaId }: ElencoVoceDto): Promise<StreamableFile> {
    const voce = leggiVoce(nome);
    const filtri = { ...this.filtri(dal, al), categoriaId };
    return fileCsv(
      voce,
      ["Nome", "Dettaglio", "Data", "Importo in euro"],
      (pagina, quante) => this.repository.elenco(voce, filtri, (pagina - 1) * quante, quante),
      (r) => [r.titolo, r.dettaglio, giornoCsv(r.data), euroCsv(r.importoCentesimi)],
    );
  }

  private filtri(dal?: string, al?: string): Filtri {
    const adesso = this.orologio.adesso();
    const periodo = leggiPeriodo(dal, al, adesso);
    if (typeof periodo === "string") throw new ErroreValidazione([{ campo: "dal", messaggio: periodo }]);
    return { periodo, adesso };
  }
}

// Le date da rispettare in un solo punto (FR-REP-01). Gli elenchi sono quelli della vista d'insieme.
// Il promemoria dell'estratto conto arriva con l'importazione, che è un extra finale (PRD v3.9).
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
  @ApiOperation({ summary: "Per ogni scadenza quante sono e la prima" })
  @ApiOkResponse({ type: ScadenzeRisposta })
  async elenca(): Promise<ScadenzeRisposta> {
    const adesso = this.orologio.adesso();
    const oggi = oggiInItalia(adesso);
    const scadenze = await this.repository.scadenze({ adesso, periodo: { dal: oggi, al: oggi } });
    return { scadenze: scadenze.map((s) => ({ ...s, prima: s.prima?.toISOString() ?? null })) };
  }
}

// Il lavoro nell'ordine in cui arriva, dalla famiglia al rinnovo (AMM-07). I numeri sono quelli degli elenchi (NFR-17).
@ApiTags("vista-insieme")
@ApiBearerAuth()
@Controller("flusso")
export class FlussoController {
  constructor(
    private readonly repository: RepositoryVista,
    private readonly orologio: Orologio,
  ) {}

  @Get()
  @Ruoli("amministratore")
  @ApiOperation({ summary: "Per ogni passo che cosa aspetta, chi deve fare la prossima mossa e le prime righe" })
  @ApiOkResponse({ type: FlussoRisposta })
  async passi(): Promise<FlussoRisposta> {
    const adesso = this.orologio.adesso();
    const oggi = oggiInItalia(adesso);
    const passi = await this.repository.flusso({ adesso, periodo: { dal: oggi, al: oggi } });
    return { passi: passi.map(({ passo, voci }) => ({ passo, voci: voci.map((v) => ({ ...v, prime: v.prime.map(comeRiga) })) })) };
  }
}

const comeRiga = (r: Riga) => ({ ...r, data: r.data?.toISOString() ?? null });

function leggiVoce(voce: string): Voce {
  const trovata = VOCI.find((v) => v === voce);
  if (!trovata) throw new NotFoundException("Questo elenco non esiste.");
  return trovata;
}
