import { Body, Controller, Delete, Get, HttpCode, NotFoundException, Param, ParseUUIDPipe, Patch, Post, Query } from "@nestjs/common";
import { ApiBearerAuth, ApiConflictResponse, ApiCreatedResponse, ApiNoContentResponse, ApiOkResponse, ApiOperation, ApiTags, ApiUnprocessableEntityResponse } from "@nestjs/swagger";
import { IdentitaCorrente, Ruoli } from "../../../comune/sicurezza/decoratori";
import type { Identita } from "../../../comune/sicurezza/identita";
import { ServizioRichieste } from "../applicazione/servizio-richieste";
import type { RichiestaCompleta } from "../dati/repository-richieste";
import { AggiornaRichiestaDto, CandidatoRisposta, CercaBeneficiariDto, CreaRichiestaDto, ElencoRichiesteDto, ElencoRichiesteRisposta, FotoRichiestaRisposta, RichiestaRisposta, ScegliFotoDto } from "./dto";

const ID = new ParseUUIDPipe({ exceptionFactory: () => new NotFoundException("Richiesta non trovata.") });

// Richieste di sostegno (AMM-01). Per ora solo l'amministratore: il volontario abilitato e la lettura
// per la vetrina (cap. 11.1) arrivano con i loro passi, con i soli dati che possono vedere.
@ApiTags("richieste")
@ApiBearerAuth()
@Ruoli("amministratore")
@Controller("richieste")
export class RichiesteController {
  constructor(private readonly richieste: ServizioRichieste) {}

  @Get()
  @ApiOperation({ summary: "Richieste di sostegno, dalla più recente, anche in bozza" })
  @ApiOkResponse({ type: ElencoRichiesteRisposta })
  async elenca(@Query() parametri: ElencoRichiesteDto): Promise<ElencoRichiesteRisposta> {
    const { righe, totale } = await this.richieste.elenca(parametri.stato, parametri.page, parametri.pageSize);
    return { items: righe.map(richiestaRisposta), page: parametri.page, pageSize: parametri.pageSize, totalItems: totale };
  }

  // Prima di ":id", altrimenti "beneficiari" verrebbe letto come un id.
  @Get("beneficiari")
  @ApiOperation({ summary: "Bambini nel programma e famiglie a cui si può intestare una richiesta" })
  @ApiOkResponse({ type: [CandidatoRisposta] })
  async cercaBeneficiari(@Query() { testo }: CercaBeneficiariDto): Promise<CandidatoRisposta[]> {
    const { bambini, famiglie } = await this.richieste.cercaBeneficiari(testo);
    return [
      ...bambini.map((b) => ({ tipo: "bambino" as const, id: b.id, codice: b.codice, nome: nomeCompleto(b), villaggio: b.villaggio, dataNascita: b.data_nascita.toISOString().slice(0, 10) })),
      ...famiglie.map((f) => ({ tipo: "famiglia" as const, id: f.id, codice: f.codice, nome: f.genitore_tutore, villaggio: f.villaggio, dataNascita: null })),
    ];
  }

  @Get(":id")
  @ApiOperation({ summary: "Una richiesta di sostegno" })
  @ApiOkResponse({ type: RichiestaRisposta })
  async trova(@Param("id", ID) id: string): Promise<RichiestaRisposta> {
    return richiestaRisposta(await this.richieste.trova(id));
  }

  @Post()
  @ApiOperation({ summary: "Nuova richiesta in bozza: nessun donatore la vede fino all'approvazione" })
  @ApiCreatedResponse({ type: RichiestaRisposta })
  @ApiUnprocessableEntityResponse({ description: "Categoria non adatta, o bambino non più nel programma" })
  async crea(@IdentitaCorrente() autore: Identita, @Body() dati: CreaRichiestaDto): Promise<RichiestaRisposta> {
    return richiestaRisposta(await this.richieste.crea({ ...dati, titolo: dati.titolo.trim(), storia: dati.storia.trim() }, autore.id));
  }

  @Patch(":id")
  @ApiOperation({ summary: "Corregge una richiesta; ogni campo cambiato va nel registro (AMM-01 AC-04)" })
  @ApiOkResponse({ type: RichiestaRisposta })
  @ApiConflictResponse({ description: "Costo o categoria dopo il primo pagamento, storia vuota dopo l'approvazione, oppure richiesta chiusa" })
  async aggiorna(@IdentitaCorrente() autore: Identita, @Param("id", ID) id: string, @Body() dati: AggiornaRichiestaDto): Promise<RichiestaRisposta> {
    return richiestaRisposta(await this.richieste.aggiorna(id, { ...dati, titolo: dati.titolo?.trim(), storia: dati.storia?.trim() }, autore.id));
  }

  @Get(":id/foto")
  @ApiOperation({ summary: "Le foto pubbliche del beneficiario, con quelle scelte per la vetrina (FR-FOTO-01)" })
  @ApiOkResponse({ type: FotoRichiestaRisposta })
  foto(@Param("id", ID) id: string): Promise<FotoRichiestaRisposta> {
    return this.richieste.foto(id);
  }

  @Patch(":id/foto")
  @ApiOperation({ summary: "Sceglie le foto di una richiesta, nell'ordine: la prima è la copertina (AMM-01 AC-06)" })
  @ApiOkResponse({ type: FotoRichiestaRisposta })
  @ApiConflictResponse({ description: "La richiesta è chiusa" })
  @ApiUnprocessableEntityResponse({ description: "Foto non pubblica o di un altro beneficiario, oppure manca il consenso" })
  scegliFoto(@IdentitaCorrente() autore: Identita, @Param("id", ID) id: string, @Body() { contenutoIds }: ScegliFotoDto): Promise<FotoRichiestaRisposta> {
    return this.richieste.scegliFoto(id, contenutoIds, autore.id);
  }

  @Post(":id/approvazione")
  @HttpCode(200)
  @ApiOperation({ summary: "Approva una bozza: riceve il codice RIC e diventa aperta (AMM-01 AC-01)" })
  @ApiOkResponse({ type: RichiestaRisposta })
  @ApiConflictResponse({ description: "La richiesta non è più in bozza" })
  @ApiUnprocessableEntityResponse({ description: "Mancano il modulo di consenso, la storia o la conferma del bambino" })
  async approva(@IdentitaCorrente() autore: Identita, @Param("id", ID) id: string): Promise<RichiestaRisposta> {
    return richiestaRisposta(await this.richieste.approva(id, autore.id));
  }

  @Delete(":id")
  @HttpCode(204)
  @ApiOperation({ summary: "Cancella una bozza" })
  @ApiNoContentResponse()
  @ApiConflictResponse({ description: "La richiesta non è più in bozza" })
  async elimina(@IdentitaCorrente() autore: Identita, @Param("id", ID) id: string): Promise<void> {
    await this.richieste.elimina(id, autore.id);
  }
}

const nomeCompleto = (b: { nome: string; cognome: string | null }) => (b.cognome ? `${b.nome} ${b.cognome}` : b.nome);

function richiestaRisposta(r: RichiestaCompleta): RichiestaRisposta {
  // Il database garantisce un beneficiario, uno solo (richiesta_un_beneficiario).
  const beneficiario = r.bambino
    ? { tipo: "bambino" as const, id: r.bambino.id, codice: r.bambino.codice, nome: nomeCompleto(r.bambino) }
    : { tipo: "famiglia" as const, id: r.famiglia!.id, codice: r.famiglia!.codice, nome: r.famiglia!.genitore_tutore };
  return {
    id: r.id,
    codice: r.codice,
    stato: r.stato,
    titolo: r.titolo,
    storia: r.storia,
    costoCentesimi: r.costo_centesimi,
    categoria: r.categoria,
    beneficiario,
    famigliaId: r.bambino?.famiglia_id ?? r.famiglia!.id,
    creatoIl: r.creato_il.toISOString(),
  };
}
