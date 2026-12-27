import { Body, Controller, Get, Param, Patch, Post, Query } from "@nestjs/common";
import { ApiBearerAuth, ApiConflictResponse, ApiCreatedResponse, ApiNotFoundResponse, ApiOkResponse, ApiOperation, ApiTags } from "@nestjs/swagger";
import { parole } from "../../../comune/ricerca";
import { IdentitaCorrente, Ruoli } from "../../../comune/sicurezza/decoratori";
import type { Identita } from "../../../comune/sicurezza/identita";
import { ServizioPadrini } from "../applicazione/servizio-padrini";
import { RepositoryPadrini } from "../dati/repository-padrini";
import { ID } from "./donazioni.controller";
import { AbbinamentoDto, bambinoLibero, CercaBambiniLiberiDto, CercaPadriniDto, ModificaPadrinoDto, PadrinoDto, PadrinoRisposta, padrinoRisposta, PaginaBambiniLiberiRisposta, PaginaPadriniRisposta } from "./dto-padrini";

// Padrini storici inseriti a mano e abbinati ai loro bambini (AMM-09): solo l'amministratore (AC-06).
@ApiTags("padrini storici")
@ApiBearerAuth()
@Ruoli("amministratore")
@Controller()
export class PadriniController {
  constructor(
    private readonly padrini: ServizioPadrini,
    private readonly repository: RepositoryPadrini,
  ) {}

  @Post("sostenitori")
  @ApiOperation({ summary: "Aggiunge un padrino storico, senza account" })
  @ApiCreatedResponse({ type: PadrinoRisposta })
  @ApiConflictResponse({ description: "Possibile doppione: stesso nome e cognome" })
  async crea(@IdentitaCorrente() chi: Identita, @Body() { nome, cognome, email, telefono, indizi, confermaDoppione }: PadrinoDto): Promise<PadrinoRisposta> {
    const dati = { nome, cognome, email: email ?? null, telefono: telefono ?? null, indizi_recupero: indizi ?? null };
    return padrinoRisposta(await this.repository.crea(dati, confermaDoppione === true, chi.id));
  }

  @Patch("sostenitori/:id")
  @ApiOperation({ summary: "Corregge un padrino storico senza account" })
  @ApiOkResponse({ type: PadrinoRisposta })
  @ApiNotFoundResponse()
  @ApiConflictResponse({ description: "Ha già un account" })
  async aggiorna(@IdentitaCorrente() chi: Identita, @Param("id", ID) id: string, @Body() { indizi, ...dati }: ModificaPadrinoDto): Promise<PadrinoRisposta> {
    return padrinoRisposta(await this.repository.aggiorna(id, { ...dati, ...(indizi !== undefined && { indizi_recupero: indizi }) }, chi.id));
  }

  @Get("abbinamenti")
  @ApiOperation({ summary: "I padrini storici senza bambino, oppure tutti" })
  @ApiOkResponse({ type: PaginaPadriniRisposta })
  async elenca(@Query() { testo, tutti, page, pageSize }: CercaPadriniDto): Promise<PaginaPadriniRisposta> {
    const { totale, righe } = await this.repository.elenca(!tutti, parole(testo ?? ""), page, pageSize);
    return { items: righe.map(padrinoRisposta), page, pageSize, totalItems: totale };
  }

  @Get("abbinamenti/bambini")
  @ApiOperation({ summary: "I bambini attivi senza padrino" })
  @ApiOkResponse({ type: PaginaBambiniLiberiRisposta })
  async bambini(@Query() { testo, page, pageSize }: CercaBambiniLiberiDto): Promise<PaginaBambiniLiberiRisposta> {
    const { totale, righe } = await this.repository.bambiniSenzaPadrino(parole(testo ?? ""), page, pageSize);
    const adesso = new Date();
    return { items: righe.map((b) => bambinoLibero(b, adesso)), page, pageSize, totalItems: totale };
  }

  @Post("abbinamenti")
  @ApiOperation({ summary: "Collega il padrino al bambino, con la conferma della referente: nasce l'adozione attiva (AC-04)" })
  @ApiCreatedResponse({ type: PadrinoRisposta })
  @ApiNotFoundResponse()
  @ApiConflictResponse({ description: "Il bambino ha già un padrino o è uscito dal programma" })
  async abbina(@IdentitaCorrente() chi: Identita, @Body() dati: AbbinamentoDto): Promise<PadrinoRisposta> {
    return padrinoRisposta(await this.padrini.abbina(dati, chi.id));
  }
}
