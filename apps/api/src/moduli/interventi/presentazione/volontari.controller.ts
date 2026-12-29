import { Body, ConflictException, Controller, Delete, ForbiddenException, Get, HttpCode, HttpStatus, NotFoundException, Param, ParseUUIDPipe, Post, Query } from "@nestjs/common";
import { ApiBearerAuth, ApiConflictResponse, ApiCreatedResponse, ApiForbiddenResponse, ApiNoContentResponse, ApiNotFoundResponse, ApiOkResponse, ApiOperation, ApiTags } from "@nestjs/swagger";
import { Orologio } from "../../../comune/orologio/orologio";
import { parole } from "../../../comune/ricerca";
import { IdentitaCorrente, Permesso, Ruoli } from "../../../comune/sicurezza/decoratori";
import type { Identita } from "../../../comune/sicurezza/identita";
import { comeModulo } from "../../famiglie/dati/repository-famiglie";
import { consensiEffettivi, moduloCorrente } from "../../famiglie/dominio/consensi";
import { ServizioInterventi } from "../applicazione/servizio-interventi";
import { RepositoryConsegne } from "../dati/repository-consegne";
import { RepositoryCoseDaFare } from "../dati/repository-cose-da-fare";
import { RepositoryImpostazioni } from "../../impostazioni/dati/repository-impostazioni";
import { mesiFa, tipiVisibili } from "../dominio/cose-da-fare";
import { interventoRisposta, InterventoRisposta } from "./dto";
import { CercaFamiglieDto, ConsegnaDto, CoseDaFareDto, cosaRisposta, FamigliaConsegnaRisposta, PaginaCoseDaFareRisposta, PresaInCaricoDto, VoceInAttesaRisposta, VolontarioRisposta } from "./dto-volontari";

const ID = new ParseUUIDPipe();
const amministratore = (chi: Identita) => chi.ruoli.includes("amministratore");

// Consegne delle voci fisse (FR-INT-08) e "Cose da fare" (VOL-03).
@ApiTags("interventi")
@ApiBearerAuth()
@Controller()
export class VolontariController {
  constructor(
    private readonly interventi: ServizioInterventi,
    private readonly consegne: RepositoryConsegne,
    private readonly cose: RepositoryCoseDaFare,
    private readonly orologio: Orologio,
    private readonly impostazioni: RepositoryImpostazioni,
  ) {}

  @Get("consegne/in-attesa")
  @Permesso("carica_prove")
  @ApiOperation({ summary: "Le voci fisse con donazioni che aspettano una consegna" })
  @ApiOkResponse({ type: [VoceInAttesaRisposta] })
  async inAttesa(): Promise<VoceInAttesaRisposta[]> {
    return (await this.consegne.inAttesa()).map((v) => ({ categoriaId: v.id, nome: v.nome, donazioni: v.donazioni, dal: v.dal.toISOString() }));
  }

  @Get("consegne/famiglie")
  @Permesso("carica_prove")
  @ApiOperation({ summary: "Cerca la famiglia che ha ricevuto la consegna, senza dati riservati" })
  @ApiOkResponse({ type: [FamigliaConsegnaRisposta] })
  async famiglie(@Query() { testo }: CercaFamiglieDto): Promise<FamigliaConsegnaRisposta[]> {
    const famiglie = await this.consegne.cercaFamiglie(parole(testo));
    return famiglie.map((f) => ({ codice: f.codice!, villaggio: f.villaggio, bambini: f.bambini.map((b) => b.nome), consensoFoto: consensiEffettivi(moduloCorrente(f.moduli_consenso.map(comeModulo))).padrino }));
  }

  @Post("consegne")
  @Permesso("carica_prove")
  @ApiOperation({ summary: "Registra una consegna: raccoglie tutte le donazioni di quella voce ancora da rendicontare (VOL-01 AC-04)" })
  @ApiCreatedResponse({ type: InterventoRisposta })
  @ApiNotFoundResponse({ description: "Famiglia non trovata" })
  @ApiConflictResponse({ description: "Nessuna donazione in attesa per questa voce" })
  async consegna(@IdentitaCorrente() chi: Identita, @Body() { categoriaId, codiceFamiglia }: ConsegnaDto): Promise<InterventoRisposta> {
    const esito = await this.consegne.registra(categoriaId, codiceFamiglia, chi.id);
    if (esito === "famiglia") throw new NotFoundException("Famiglia non trovata.");
    if (esito === "nessuna") throw new ConflictException("Nessuna donazione aspetta questa consegna: forse è già stata registrata.");
    return interventoRisposta(await this.interventi.trova(esito.id));
  }

  @Delete("consegne/:id")
  @Permesso("carica_prove")
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: "Annulla una consegna registrata per errore, finché non ha prove" })
  @ApiNoContentResponse()
  @ApiNotFoundResponse()
  @ApiConflictResponse({ description: "Ha già delle prove, o non è una consegna" })
  async annullaConsegna(@IdentitaCorrente() chi: Identita, @Param("id", ID) id: string): Promise<void> {
    await this.interventi.trova(id);
    if (!(await this.consegne.annulla(id, chi.id))) throw new ConflictException("Si annulla solo una consegna senza prove: prima vanno eliminate le foto.");
  }

  @Get("cose-da-fare")
  @Ruoli("amministratore", "volontario")
  @ApiOperation({ summary: "Le cose da fare che rientrano nei miei permessi, dalla più vecchia (VOL-03)" })
  @ApiOkResponse({ type: PaginaCoseDaFareRisposta })
  async elenca(@IdentitaCorrente() chi: Identita, @Query() { tipo, villaggio, page, pageSize }: CoseDaFareDto): Promise<PaginaCoseDaFareRisposta> {
    const capo = amministratore(chi);
    const tipi = tipiVisibili(capo, capo ? [] : await this.cose.permessi(chi.id), tipo);
    const { totale, righe } = await this.cose.elenca(tipi, villaggio?.trim() || undefined, capo ? null : chi.id, mesiFa(this.orologio.adesso(), (await this.impostazioni.leggi()).mesiSenzaAggiornamenti), page, pageSize);
    return { items: righe.map((c) => cosaRisposta(c, chi.id)), page, pageSize, totalItems: totale };
  }

  @Get("cose-da-fare/volontari")
  @Ruoli("amministratore")
  @ApiOperation({ summary: "I volontari a cui si può assegnare una voce" })
  @ApiOkResponse({ type: [VolontarioRisposta] })
  async volontari(): Promise<VolontarioRisposta[]> {
    return (await this.cose.volontari()).map((v) => ({ id: v.id, nome: `${v.nome} ${v.cognome}`.trim() }));
  }

  @Post("interventi/:id/presa-in-carico")
  @Permesso("carica_prove")
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: "Prendo in carico la voce; l'amministratore la può riassegnare (VOL-03 AC-03)" })
  @ApiNoContentResponse()
  @ApiForbiddenResponse()
  @ApiNotFoundResponse()
  @ApiConflictResponse({ description: "Già presa da un'altra persona, o già rendicontata" })
  async prendi(@IdentitaCorrente() chi: Identita, @Param("id", ID) id: string, @Body() { utenteId }: PresaInCaricoDto): Promise<void> {
    const capo = amministratore(chi);
    if (utenteId && utenteId !== chi.id) {
      if (!capo) throw new ForbiddenException("Solo l'amministratore può assegnare una voce a un'altra persona.");
      if (!(await this.cose.volontari()).some((v) => v.id === utenteId)) throw new NotFoundException("Volontario non trovato, o senza il permesso di caricare le prove.");
    }
    await this.interventi.trova(id);
    if (!(await this.cose.prendi(id, utenteId ?? chi.id, capo, this.orologio.adesso(), chi.id))) throw new ConflictException("Questa voce l'ha già presa un'altra persona, o è già rendicontata.");
  }

  @Delete("interventi/:id/presa-in-carico")
  @Permesso("carica_prove")
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: "La voce torna libera: chi l'ha presa, o l'amministratore" })
  @ApiNoContentResponse()
  @ApiConflictResponse({ description: "Non l'ho presa io" })
  async lascia(@IdentitaCorrente() chi: Identita, @Param("id", ID) id: string): Promise<void> {
    if (!(await this.cose.lascia(id, amministratore(chi) ? null : chi.id, chi.id))) throw new ConflictException("Questa voce non è in carico a te.");
  }
}
