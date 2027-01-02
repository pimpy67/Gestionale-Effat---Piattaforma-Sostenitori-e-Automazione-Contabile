import { Body, Controller, Delete, Get, HttpCode, NotFoundException, Param, ParseUUIDPipe, Patch, Post, Query, StreamableFile } from "@nestjs/common";
import { ApiBearerAuth, ApiConflictResponse, ApiCreatedResponse, ApiNoContentResponse, ApiOkResponse, ApiOperation, ApiTags, ApiUnprocessableEntityResponse } from "@nestjs/swagger";
import { euroCsv, fileCsv, giornoCsv, RispostaCsv } from "../../../comune/elenchi/file-csv";
import { IdentitaCorrente, Permesso, Ruoli } from "../../../comune/sicurezza/decoratori";
import type { Identita } from "../../../comune/sicurezza/identita";
import { oggiInItalia } from "../../famiglie/dominio/uscita";
import { ServizioRichieste, type Autore } from "../applicazione/servizio-richieste";
import type { RichiestaCompleta } from "../dati/repository-richieste";
import { anniCompiuti } from "../../famiglie/dominio/eta";
import { AggiornaRichiestaDto, CandidatoRisposta, CercaBeneficiariDto, CreaRichiestaDto, ElencoRichiesteDto, ElencoRichiesteRisposta, FotoRichiestaRisposta, PercorsoRisposta, RichiestaRisposta, RimandoDto, ScegliFotoDto } from "./dto";

const ID = new ParseUUIDPipe({ exceptionFactory: () => new NotFoundException("Richiesta non trovata.") });

// Richieste di sostegno (AMM-01): l'amministratore e il volontario abilitato, che prepara le bozze e vede solo i dati
// non sensibili (Allegato B). Approvare spetta all'amministratore; il volontario cancella solo le bozze create da lui. La lettura per la vetrina arriva con il suo passo.
@ApiTags("richieste")
@ApiBearerAuth()
@Permesso("prepara_richieste")
@Controller("richieste")
export class RichiesteController {
  constructor(private readonly richieste: ServizioRichieste) {}

  @Get()
  @ApiOperation({ summary: "Richieste di sostegno, dalla più recente, anche in bozza" })
  @ApiOkResponse({ type: ElencoRichiesteRisposta })
  async elenca(@IdentitaCorrente() chi: Identita, @Query() parametri: ElencoRichiesteDto): Promise<ElencoRichiesteRisposta> {
    const { righe, totale } = await this.richieste.elenca(parametri, parametri.page, parametri.pageSize);
    return { items: await this.risposte(righe, chi), page: parametri.page, pageSize: parametri.pageSize, totalItems: totale };
  }

  @Get("csv")
  @Ruoli("amministratore")
  @ApiOperation({ summary: "Lo stesso elenco, intero, in un file CSV per Excel (FR-REP-01)" })
  @RispostaCsv()
  async csv(@Query() parametri: ElencoRichiesteDto): Promise<StreamableFile> {
    return fileCsv(
      "richieste",
      ["Codice", "Titolo", "Tipo", "Per", "Costo in euro", "Stato", "Creata il"],
      (pagina, quante) => this.richieste.elenca(parametri, pagina, quante),
      (r) => [r.codice, r.titolo, r.categoria.nome, [r.bambino?.nome, r.bambino?.codice ?? r.famiglia?.codice].filter(Boolean).join(" "), euroCsv(r.costo_centesimi), r.stato, giornoCsv(r.creato_il)],
    );
  }

  // Prima di ":id", altrimenti "beneficiari" verrebbe letto come un id.
  @Get("beneficiari")
  @ApiOperation({ summary: "Bambini nel programma e famiglie a cui si può intestare una richiesta" })
  @ApiOkResponse({ type: [CandidatoRisposta] })
  async cercaBeneficiari(@IdentitaCorrente() chi: Identita, @Query() { testo }: CercaBeneficiariDto): Promise<CandidatoRisposta[]> {
    const riservati = eAmministratore(chi);
    const oggi = oggiInItalia(new Date());
    const { bambini, famiglie } = await this.richieste.cercaBeneficiari(testo, riservati);
    return [
      ...bambini.map((b) => {
        const nascita = b.data_nascita.toISOString().slice(0, 10);
        return { ...beneficiarioBambino(b, riservati), villaggio: b.villaggio, dataNascita: riservati ? nascita : null, eta: anniCompiuti(nascita, oggi) };
      }),
      ...famiglie.map((f) => ({ ...beneficiarioFamiglia(f, riservati), villaggio: f.villaggio, dataNascita: null, eta: null })),
    ];
  }

  @Get(":id")
  @ApiOperation({ summary: "Una richiesta di sostegno" })
  @ApiOkResponse({ type: RichiestaRisposta })
  async trova(@IdentitaCorrente() chi: Identita, @Param("id", ID) id: string): Promise<RichiestaRisposta> {
    return this.risposta(await this.richieste.trova(id), chi);
  }

  // Riguarda anche i pagamenti: solo l'amministratore.
  @Get(":id/percorso")
  @Ruoli("amministratore")
  @ApiOperation({ summary: "A che punto è la richiesta, dalla bozza a ciò che vede chi ha donato" })
  @ApiOkResponse({ type: PercorsoRisposta })
  async percorso(@Param("id", ID) id: string): Promise<PercorsoRisposta> {
    const { tappe, ...resto } = await this.richieste.percorso(id);
    return { ...resto, tappe: tappe.map((t) => ({ ...t, il: t.il?.toISOString() ?? null })) };
  }

  @Post()
  @ApiOperation({ summary: "Nuova richiesta in bozza: nessun donatore la vede fino all'approvazione" })
  @ApiCreatedResponse({ type: RichiestaRisposta })
  @ApiUnprocessableEntityResponse({ description: "Categoria non adatta, o bambino non più nel programma" })
  async crea(@IdentitaCorrente() autore: Identita, @Body() dati: CreaRichiestaDto): Promise<RichiestaRisposta> {
    return this.risposta(await this.richieste.crea({ ...dati, titolo: dati.titolo.trim(), storia: dati.storia.trim() }, autore.id), autore);
  }

  @Patch(":id")
  @ApiOperation({ summary: "Corregge una richiesta; ogni campo cambiato va nel registro (AMM-01 AC-04)" })
  @ApiOkResponse({ type: RichiestaRisposta })
  @ApiConflictResponse({ description: "Costo o categoria dopo il primo pagamento, storia vuota dopo l'approvazione, oppure richiesta chiusa" })
  async aggiorna(@IdentitaCorrente() autore: Identita, @Param("id", ID) id: string, @Body() dati: AggiornaRichiestaDto): Promise<RichiestaRisposta> {
    return this.risposta(await this.richieste.aggiorna(id, { ...dati, titolo: dati.titolo?.trim(), storia: dati.storia?.trim() }, comeAutore(autore)), autore);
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
    return this.richieste.scegliFoto(id, contenutoIds, comeAutore(autore));
  }

  @Post(":id/approvazione")
  @Ruoli("amministratore")
  @HttpCode(200)
  @ApiOperation({ summary: "Approva una bozza: riceve il codice RIC e diventa aperta (AMM-01 AC-01)" })
  @ApiOkResponse({ type: RichiestaRisposta })
  @ApiConflictResponse({ description: "La richiesta non è più in bozza" })
  @ApiUnprocessableEntityResponse({ description: "Mancano il modulo di consenso, la storia o la conferma del bambino" })
  async approva(@IdentitaCorrente() autore: Identita, @Param("id", ID) id: string): Promise<RichiestaRisposta> {
    return this.risposta(await this.richieste.approva(id, autore.id), autore);
  }

  @Post(":id/rimando")
  @Ruoli("amministratore")
  @HttpCode(200)
  @ApiOperation({ summary: "Rimanda la bozza al volontario con una nota (AMM-01 AC-06)" })
  @ApiOkResponse({ type: RichiestaRisposta })
  @ApiConflictResponse({ description: "La richiesta non è più in bozza" })
  async rimanda(@IdentitaCorrente() autore: Identita, @Param("id", ID) id: string, @Body() { nota }: RimandoDto): Promise<RichiestaRisposta> {
    return this.risposta(await this.richieste.segnaRimando(id, nota.trim(), autore.id), autore);
  }

  @Delete(":id/rimando")
  @ApiOperation({ summary: "La bozza è corretta: torna tra quelle da approvare (AMM-01 AC-06)" })
  @ApiOkResponse({ type: RichiestaRisposta })
  @ApiConflictResponse({ description: "La richiesta non è più in bozza" })
  async correzioneFinita(@IdentitaCorrente() autore: Identita, @Param("id", ID) id: string): Promise<RichiestaRisposta> {
    return this.risposta(await this.richieste.segnaRimando(id, null, autore.id), autore);
  }

  @Delete(":id")
  @HttpCode(204)
  @ApiOperation({ summary: "Cancella una bozza; il volontario solo quelle create da lui" })
  @ApiNoContentResponse()
  @ApiConflictResponse({ description: "La richiesta non è più in bozza" })
  async elimina(@IdentitaCorrente() autore: Identita, @Param("id", ID) id: string): Promise<void> {
    await this.richieste.elimina(id, comeAutore(autore));
  }

  private async risposta(richiesta: RichiestaCompleta, chi: Identita): Promise<RichiestaRisposta> {
    return (await this.risposte([richiesta], chi))[0]!;
  }

  private async risposte(righe: RichiestaCompleta[], chi: Identita): Promise<RichiestaRisposta[]> {
    const cancellabili = await this.richieste.cancellabili(righe, comeAutore(chi));
    return righe.map((r) => richiestaRisposta(r, eAmministratore(chi), cancellabili.has(r.id)));
  }
}

const eAmministratore = (chi: Identita) => chi.ruoli.includes("amministratore");
const comeAutore = (chi: Identita): Autore => ({ id: chi.id, amministratore: eAmministratore(chi) });

// Al volontario niente cognome né genitore o tutore (Allegato B): restano il nome del bambino e i codici.
const beneficiarioBambino = (b: { id: string; codice: string | null; nome: string; cognome: string | null }, riservati: boolean) => ({
  tipo: "bambino" as const,
  id: b.id,
  codice: b.codice,
  nome: riservati ? nomeCompleto(b) : b.nome,
});
const beneficiarioFamiglia = (f: { id: string; codice: string | null; genitore_tutore: string }, riservati: boolean) => ({
  tipo: "famiglia" as const,
  id: f.id,
  codice: f.codice,
  nome: riservati ? f.genitore_tutore : null,
});
const nomeCompleto = (b: { nome: string; cognome: string | null }) => (b.cognome ? `${b.nome} ${b.cognome}` : b.nome);

function richiestaRisposta(r: RichiestaCompleta, riservati: boolean, cancellabile: boolean): RichiestaRisposta {
  // Il database garantisce un beneficiario, uno solo (richiesta_un_beneficiario).
  const beneficiario = r.bambino ? beneficiarioBambino(r.bambino, riservati) : beneficiarioFamiglia(r.famiglia!, riservati);
  return {
    id: r.id,
    codice: r.codice,
    stato: r.stato,
    titolo: r.titolo,
    storia: r.storia,
    costoCentesimi: r.costo_centesimi,
    notaRimando: r.nota_rimando,
    categoria: r.categoria,
    beneficiario,
    famigliaId: r.bambino?.famiglia_id ?? r.famiglia!.id,
    creatoIl: r.creato_il.toISOString(),
    cancellabile,
  };
}
