import { applyDecorators, BadRequestException, Body, Controller, Get, Headers, HttpCode, NotFoundException, Param, ParseUUIDPipe, Patch, Post, Query, StreamableFile, UploadedFile, UseInterceptors } from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { ApiBearerAuth, ApiBody, ApiConflictResponse, ApiConsumes, ApiCreatedResponse, ApiExtraModels, ApiHeader, ApiNotFoundResponse, ApiOkResponse, ApiOperation, ApiTags, getSchemaPath } from "@nestjs/swagger";
import { euroCsv, fileCsv, giornoCsv, RispostaCsv } from "../../../comune/elenchi/file-csv";
import { IdentitaCorrente, Ruoli } from "../../../comune/sicurezza/decoratori";
import type { Identita } from "../../../comune/sicurezza/identita";
import { DIMENSIONE_MASSIMA_SCANSIONE } from "../../famiglie/dominio/scansione";
import { RepositoryImpostazioni } from "../../impostazioni/dati/repository-impostazioni";
import { ImpostazioniDonazioni } from "../applicazione/impostazioni-donazioni";
import { Pagamenti } from "../applicazione/pagamenti";
import { ServizioCarta } from "../applicazione/servizio-carta";
import { ServizioDatiFiscali } from "../applicazione/servizio-dati-fiscali";
import { ServizioDonazioni } from "../applicazione/servizio-donazioni";
import {
  AnnullamentoDto, CheckoutDto, DatiFiscaliDto, DatiFiscaliRisposta, DonazioneAmministratoreRisposta, donazioneAmministratore, DonazioneRisposta, donazioneRisposta,
  ElencoDonazioniAmministratoreDto, ElencoDonazioniDto, ImpegnoRisposta, MetodiRisposta, PaginaDonazioniAmministratoreRisposta, PaginaDonazioniRisposta, PagamentoDto, PaginaPagamentoRisposta, VerificaPagamentoRisposta,
} from "./dto";

export const ID = new ParseUUIDPipe({ exceptionFactory: () => new NotFoundException("Non trovato.") });
const SESSIONE = /^cs_[A-Za-z0-9_]{5,250}$/;
const CHIAVE = /^[A-Za-z0-9-]{8,100}$/;

export function chiaveValida(chiave: string | undefined): string | null {
  if (chiave === undefined) return null;
  if (!CHIAVE.test(chiave)) throw new BadRequestException("Idempotency-Key non valida.");
  return chiave;
}

// La risposta cambia con il metodo: la pagina di Stripe per la carta, l'impegno per il bonifico.
export const RispostaCheckout = () =>
  applyDecorators(ApiExtraModels(ImpegnoRisposta, PaginaPagamentoRisposta), ApiCreatedResponse({ schema: { oneOf: [{ $ref: getSchemaPath(ImpegnoRisposta) }, { $ref: getSchemaPath(PaginaPagamentoRisposta) }] } }));

// Donare con carta (SOS-04) o con bonifico (SOS-05). Chi dona vede solo le proprie donazioni (FR-VIS-01).
@ApiTags("donazioni")
@ApiBearerAuth()
@Controller()
export class DonazioniController {
  constructor(
    private readonly donazioni: ServizioDonazioni,
    private readonly fiscali: ServizioDatiFiscali,
    private readonly carta: ServizioCarta,
    private readonly impostazioni: RepositoryImpostazioni,
    private readonly pagamenti: Pagamenti,
    private readonly conto: ImpostazioniDonazioni,
  ) {}

  // Dopo quanti giorni un bonifico senza quietanza si annulla.
  private giorni = async () => (await this.impostazioni.leggi()).bonificoDecadenza;

  @Get("me/dati-fiscali")
  @Ruoli("simpatizzante", "sostenitore")
  @ApiOperation({ summary: "I miei dati per la certificazione (SOS-02)" })
  @ApiOkResponse({ type: DatiFiscaliRisposta })
  async datiFiscali(@IdentitaCorrente() chi: Identita): Promise<DatiFiscaliRisposta> {
    return datiFiscaliRisposta(await this.fiscali.leggi(chi.id));
  }

  @Patch("me/dati-fiscali")
  @Ruoli("simpatizzante", "sostenitore")
  @ApiOperation({ summary: "Completa o cambia i miei dati: valgono per le donazioni nuove, e un codice fiscale cambiato manda un avviso (FR-SEC-02)" })
  @ApiOkResponse({ type: DatiFiscaliRisposta })
  async salvaDatiFiscali(@IdentitaCorrente() chi: Identita, @Body() dati: DatiFiscaliDto): Promise<DatiFiscaliRisposta> {
    return datiFiscaliRisposta(await this.fiscali.salva(chi.id, dati));
  }

  @Get("checkout")
  @Ruoli("simpatizzante", "sostenitore")
  @ApiOperation({ summary: "I modi di pagare attivi: chi dona vede solo quelli che funzionano (FR-PAG-01)" })
  @ApiOkResponse({ type: MetodiRisposta })
  metodi(): MetodiRisposta {
    return { carta: this.pagamenti.attivi, bonifico: this.conto.iban !== null };
  }

  @Post("checkout")
  @Ruoli("simpatizzante", "sostenitore")
  @ApiOperation({ summary: "Con carta: la pagina di Stripe dove pagare. Con bonifico: l'impegno, con IBAN e causale. Non prenota le richieste (FR-CAR-01)" })
  @ApiHeader({ name: "idempotency-key", required: false, description: "Solo per il bonifico: la stessa chiave restituisce lo stesso impegno, senza doppioni" })
  @RispostaCheckout()
  @ApiConflictResponse({ description: "Richiesta già sostenuta, o bonifico già in attesa per la stessa voce" })
  async checkout(@IdentitaCorrente() chi: Identita, @Body() dati: CheckoutDto, @Headers("idempotency-key") chiave?: string): Promise<ImpegnoRisposta | PaginaPagamentoRisposta> {
    const valida = chiaveValida(chiave);
    const voci = await this.donazioni.leggiVoci(dati.voci, dati.regolaAccettata);
    if (dati.metodo === "carta") return { urlPagamento: await this.carta.paga(chi.id, voci) };
    return { ...donazioneRisposta(await this.donazioni.creaImpegno(chi.id, voci, valida), await this.giorni()), conto: this.donazioni.conto };
  }

  @Post("me/pagamenti/:sessione/verifica")
  @HttpCode(200)
  @Ruoli("simpatizzante", "sostenitore")
  @ApiOperation({ summary: "Al ritorno da Stripe: se il pagamento è riuscito registra la donazione, una volta sola (SOS-04)" })
  @ApiOkResponse({ type: VerificaPagamentoRisposta })
  @ApiNotFoundResponse({ description: "Non esiste, o è di un'altra persona" })
  async verifica(@IdentitaCorrente() chi: Identita, @Param("sessione") sessione: string): Promise<VerificaPagamentoRisposta> {
    if (!SESSIONE.test(sessione)) throw new NotFoundException("Pagamento non trovato.");
    return { donazioneId: await this.carta.verifica(sessione, chi) };
  }

  @Get("me/donazioni")
  @Ruoli("simpatizzante", "sostenitore")
  @ApiOperation({ summary: "Le mie donazioni, le più recenti per prime (SOS-08)" })
  @ApiOkResponse({ type: PaginaDonazioniRisposta })
  async mie(@IdentitaCorrente() chi: Identita, @Query() { page, pageSize, stato, anno, dal, al }: ElencoDonazioniDto): Promise<PaginaDonazioniRisposta> {
    const giorni = await this.giorni();
    const { totale, righe } = await this.donazioni.elenca({ utenteId: chi.id, stato, anno, dal, al }, page, pageSize);
    return { items: righe.map((d) => donazioneRisposta(d, giorni)), page, pageSize, totalItems: totale };
  }

  @Get("me/donazioni/:id")
  @Ruoli("simpatizzante", "sostenitore")
  @ApiOperation({ summary: "Una mia donazione, con i dati per il bonifico" })
  @ApiOkResponse({ type: ImpegnoRisposta })
  @ApiNotFoundResponse({ description: "Non esiste, o è di un'altra persona" })
  async mia(@IdentitaCorrente() chi: Identita, @Param("id", ID) id: string): Promise<ImpegnoRisposta> {
    return { ...donazioneRisposta(await this.donazioni.mia(id, chi), await this.giorni()), conto: this.donazioni.conto };
  }

  @Post("me/donazioni/:id/annullamento")
  @HttpCode(200)
  @Ruoli("simpatizzante", "sostenitore")
  @ApiOperation({ summary: "Annulla un mio bonifico non ancora fatto: il contenuto torna nei preferiti (SOS-05 AC-08)" })
  @ApiOkResponse({ type: DonazioneRisposta })
  @ApiNotFoundResponse({ description: "Non esiste, o è di un'altra persona" })
  @ApiConflictResponse({ description: "Pagamento già registrato, o donazione già annullata" })
  async annullaMia(@IdentitaCorrente() chi: Identita, @Param("id", ID) id: string): Promise<DonazioneRisposta> {
    return donazioneRisposta(await this.donazioni.annullaMia(id, chi), await this.giorni());
  }

  @Post("donazioni/:id/quietanza")
  @Ruoli("simpatizzante", "sostenitore")
  @ApiOperation({ summary: "Carica la quietanza (PDF, JPG o PNG, fino a 10 MB): la donazione è dichiarata (FR-DON-01)" })
  @ApiConsumes("multipart/form-data")
  @ApiBody({
    schema: {
      type: "object",
      required: ["quietanza", "importoCentesimi", "data"],
      properties: { quietanza: { type: "string", format: "binary" }, importoCentesimi: { type: "integer", example: 18000 }, data: { type: "string", example: "2027-01-10" } },
    },
  })
  @ApiCreatedResponse({ type: DonazioneRisposta })
  @ApiNotFoundResponse({ description: "Non esiste, o è di un'altra persona" })
  @ApiConflictResponse({ description: "Quietanza già caricata" })
  @UseInterceptors(FileInterceptor("quietanza", { limits: { fileSize: DIMENSIONE_MASSIMA_SCANSIONE, files: 1 } }))
  async quietanza(@IdentitaCorrente() chi: Identita, @Param("id", ID) id: string, @UploadedFile() file: { buffer: Buffer } | undefined, @Body() dati: PagamentoDto): Promise<DonazioneRisposta> {
    if (!file) throw new BadRequestException("Manca il file della quietanza.");
    return donazioneRisposta(await this.donazioni.caricaQuietanza(id, chi, file.buffer, dati.importoCentesimi, dati.data), await this.giorni());
  }

  @Get("donazioni/:id/quietanza")
  @Ruoli("simpatizzante", "sostenitore", "amministratore")
  @ApiOperation({ summary: "Il file della quietanza: solo chi l'ha caricata e l'amministratore; ogni lettura è registrata" })
  @ApiOkResponse({ content: { "application/pdf": {}, "image/jpeg": {}, "image/png": {} } })
  async leggiQuietanza(@IdentitaCorrente() chi: Identita, @Param("id", ID) id: string): Promise<StreamableFile> {
    const { contenuto, tipo } = await this.donazioni.leggiQuietanza(id, chi);
    return new StreamableFile(contenuto, { type: tipo.mime, disposition: `inline; filename="quietanza.${tipo.estensione}"` });
  }

  @Get("donazioni")
  @Ruoli("amministratore")
  @ApiOperation({ summary: "Tutte le donazioni, anche appena dichiarate (NFR-18)" })
  @ApiOkResponse({ type: PaginaDonazioniAmministratoreRisposta })
  async elenca(@Query() { page, pageSize, stato, anno, dal, al, categoriaId }: ElencoDonazioniAmministratoreDto): Promise<PaginaDonazioniAmministratoreRisposta> {
    const giorni = await this.giorni();
    const { totale, righe } = await this.donazioni.elenca({ stato, anno, dal, al, categoriaId }, page, pageSize);
    return { items: righe.map((d) => donazioneAmministratore(d, giorni)), page, pageSize, totalItems: totale };
  }

  @Get("donazioni/csv")
  @Ruoli("amministratore")
  @ApiOperation({ summary: "Lo stesso elenco, intero, in un file CSV per Excel (FR-REP-01)" })
  @RispostaCsv()
  async csv(@Query() { stato, anno, dal, al, categoriaId }: ElencoDonazioniAmministratoreDto): Promise<StreamableFile> {
    const giorni = await this.giorni();
    return fileCsv(
      "donazioni",
      ["Data", "Sostenitore", "Email", "Importo in euro", "Metodo", "Stato", "Destinazione", "Causale"],
      (pagina, quante) => this.donazioni.elenca({ stato, anno, dal, al, categoriaId }, pagina, quante),
      (r) => {
        const d = donazioneAmministratore(r, giorni);
        return [giornoCsv(d.data), d.sostenitore, d.email, euroCsv(d.importoCentesimi), d.metodo, d.stato, d.quote.map((q) => q.nome).join(", "), d.causale];
      },
    );
  }

  @Post("donazioni/:id/pagamento-ricevuto")
  @HttpCode(200)
  @Ruoli("amministratore")
  @ApiOperation({ summary: "Il bonifico è sul conto ma la quietanza manca: vale come la quietanza (SOS-05 AC-09)" })
  @ApiOkResponse({ type: DonazioneAmministratoreRisposta })
  @ApiConflictResponse({ description: "Pagamento già registrato, o donazione annullata" })
  async pagamentoRicevuto(@IdentitaCorrente() chi: Identita, @Param("id", ID) id: string, @Body() dati: PagamentoDto): Promise<DonazioneAmministratoreRisposta> {
    return donazioneAmministratore(await this.donazioni.pagamentoRicevuto(id, dati.importoCentesimi, dati.data, chi.id), await this.giorni());
  }

  @Post("donazioni/:id/conferma")
  @HttpCode(200)
  @Ruoli("amministratore")
  @ApiOperation({ summary: "Il bonifico dichiarato è arrivato sul conto: la donazione è confermata (AMM-04 AC-10)" })
  @ApiOkResponse({ type: DonazioneAmministratoreRisposta })
  @ApiConflictResponse({ description: "Donazione non dichiarata" })
  async conferma(@IdentitaCorrente() chi: Identita, @Param("id", ID) id: string): Promise<DonazioneAmministratoreRisposta> {
    return donazioneAmministratore(await this.donazioni.conferma(id, chi.id), await this.giorni());
  }

  @Post("donazioni/:id/annullamento")
  @HttpCode(200)
  @Ruoli("amministratore")
  @ApiOperation({ summary: "Annulla la donazione con il motivo e riapre le richieste; non si cancella nulla (FR-DON-02)" })
  @ApiOkResponse({ type: DonazioneAmministratoreRisposta })
  @ApiConflictResponse({ description: "Donazione confermata, già annullata, o aiuto già partito" })
  async annulla(@IdentitaCorrente() chi: Identita, @Param("id", ID) id: string, @Body() { motivo }: AnnullamentoDto): Promise<DonazioneAmministratoreRisposta> {
    return donazioneAmministratore(await this.donazioni.annulla(id, motivo, chi.id), await this.giorni());
  }
}

function datiFiscaliRisposta({ sostenitore: s }: Awaited<ReturnType<ServizioDatiFiscali["leggi"]>>): DatiFiscaliRisposta {
  return {
    codiceFiscale: s?.codice_fiscale ?? null,
    telefono: s?.telefono ?? null,
    aventeDiritto: s?.avente_diritto_cf ? { nome: s.avente_diritto_nome ?? "", cognome: s.avente_diritto_cognome ?? "", codiceFiscale: s.avente_diritto_cf } : null,
    opposizioneAgenziaEntrate: s?.opposizione_agenzia_entrate ?? false,
  };
}
