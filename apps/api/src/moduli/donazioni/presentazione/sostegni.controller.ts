import { Body, Controller, Get, Headers, HttpCode, NotFoundException, Param, Post, Query, StreamableFile } from "@nestjs/common";
import { ApiBearerAuth, ApiConflictResponse, ApiCreatedResponse, ApiHeader, ApiNoContentResponse, ApiNotFoundResponse, ApiOkResponse, ApiOperation, ApiTags } from "@nestjs/swagger";
import { ErroreValidazione } from "../../../comune/errori/errore-validazione";
import { ParametriPaginazione } from "../../../comune/paginazione/paginazione";
import { euroCsv, fileCsv, giornoCsv, RispostaCsv } from "../../../comune/elenchi/file-csv";
import { IdentitaCorrente, Ruoli } from "../../../comune/sicurezza/decoratori";
import type { Identita } from "../../../comune/sicurezza/identita";
import { vetrinaRisposta } from "../../richieste/presentazione/vetrina.controller";
import { RepositoryImpostazioni } from "../../impostazioni/dati/repository-impostazioni";
import { ServizioAdozioni } from "../applicazione/servizio-adozioni";
import { ServizioCrediti } from "../applicazione/servizio-crediti";
import { ServizioCarta } from "../applicazione/servizio-carta";
import { ServizioDonazioni } from "../applicazione/servizio-donazioni";
import { RepositoryRiepilogo } from "../dati/repository-riepilogo";
import { chiaveValida, ID, RispostaCheckout } from "./donazioni.controller";
import { donazioneRisposta, ImpegnoRisposta, PaginaPagamentoRisposta } from "./dto";
import {
  AdozioneAmministratoreRisposta, adozioneAmministratore, adozioneMia, AnnualitaRisposta, ChiusuraDto, CreditoMioRisposta, creditoAmministratore, creditoRisposta, ElencoAdozioniDto, ElencoCreditiDto,
  PaginaAdozioniRisposta, PaginaCreditiRisposta, PaginaSegnalazioniRisposta, RichiestaCertificazioneDto, RinnovoDto, SegnalazioneDto, SostegniRisposta, TotaleAnnoRisposta, UsaCreditoDto,
} from "./dto-sostegni";

// L'area del sostenitore: ognuno vede solo ciò che ha donato (SOS-06, SOS-07, SOS-08, FR-VIS-01).
@ApiTags("area del sostenitore")
@ApiBearerAuth()
@Ruoli("simpatizzante", "sostenitore")
@Controller("me")
export class SostegniController {
  constructor(
    private readonly adozioni: ServizioAdozioni,
    private readonly crediti: ServizioCrediti,
    private readonly donazioni: ServizioDonazioni,
    private readonly carta: ServizioCarta,
    private readonly riepilogo: RepositoryRiepilogo,
    private readonly impostazioni: RepositoryImpostazioni,
  ) {}

  @Get("sostegni")
  @ApiOperation({ summary: "Le mie adozioni, con gli anni pagati, e gli interventi che ho sostenuto (SOS-07)" })
  @ApiOkResponse({ type: SostegniRisposta })
  async sostegni(@IdentitaCorrente() chi: Identita): Promise<SostegniRisposta> {
    const adesso = new Date();
    const regole = await this.impostazioni.leggi();
    const { adozioni, interventi, inAttesa, bambinoDaTrovare } = await this.adozioni.sostegni(chi.id);
    return {
      bambinoDaTrovare,
      adozioni: adozioni.map((a) => adozioneMia(a, this.adozioni.rinnovabile(a, regole.rinnovo), adesso, regole)),
      interventi: interventi.map((i) => ({ id: i.id, categoria: i.categoria.nome, titolo: i.richiesta?.titolo ?? null, nomeBambino: i.bambino?.nome ?? null, stato: i.stato, dal: i.creato_il.toISOString() })),
      inAttesa: inAttesa.map((q) => ({ id: q.id, categoria: q.categoria!.nome, importoCentesimi: q.importo_centesimi, dal: q.donazione.pagata_il.toISOString() })),
    };
  }

  @Post("adozioni/:id/rinnovo")
  @ApiOperation({ summary: "Rinnova l'adozione, con carta o con bonifico (FR-ADO-04)" })
  @RispostaCheckout()
  @ApiNotFoundResponse({ description: "Non esiste, o è di un'altra persona" })
  @ApiConflictResponse({ description: "Anno già pagato, bonifico già in attesa o adozione chiusa" })
  @ApiHeader({ name: "idempotency-key", required: false, description: "La stessa chiave restituisce lo stesso impegno, senza doppioni" })
  async rinnova(@IdentitaCorrente() chi: Identita, @Param("id", ID) id: string, @Body() { regolaAccettata, metodo }: RinnovoDto, @Headers("idempotency-key") chiave?: string): Promise<ImpegnoRisposta | PaginaPagamentoRisposta> {
    if (!regolaAccettata) throw new ErroreValidazione([{ campo: "regolaAccettata", messaggio: "Per donare leggi e accetta “Come funziona la tua donazione”." }]);
    const annualitaId = await this.adozioni.annualitaDaPagare(id, chi.id);
    if (metodo === "carta") return { urlPagamento: await this.carta.paga(chi.id, [{ annualitaId }]) };
    return { ...donazioneRisposta(await this.donazioni.creaImpegno(chi.id, [{ annualitaId }], chiaveValida(chiave)), (await this.impostazioni.leggi()).bonificoDecadenza), conto: this.donazioni.conto };
  }

  @Get("crediti")
  @ApiOperation({ summary: "I miei crediti solidali, con le richieste compatibili (SOS-06)" })
  @ApiOkResponse({ type: [CreditoMioRisposta] })
  async mieiCrediti(@IdentitaCorrente() chi: Identita): Promise<CreditoMioRisposta[]> {
    const adesso = new Date();
    return (await this.crediti.miei(chi.id)).map(({ credito, compatibili }) => ({ ...creditoRisposta(credito), compatibili: compatibili.map((r) => vetrinaRisposta(r, adesso)) }));
  }

  @Post("crediti/:id/utilizzo")
  @HttpCode(204)
  @ApiOperation({ summary: "Usa il credito per una richiesta dello stesso tipo e importo, senza un nuovo pagamento" })
  @ApiNoContentResponse()
  @ApiNotFoundResponse({ description: "Non esiste, o è di un'altra persona" })
  @ApiConflictResponse({ description: "Credito già usato o scaduto, richiesta non compatibile o già sostenuta" })
  usaCredito(@IdentitaCorrente() chi: Identita, @Param("id", ID) id: string, @Body() { richiesta }: UsaCreditoDto): Promise<void> {
    return this.crediti.usa(id, richiesta, chi.id);
  }

  @Get("riepiloghi")
  @ApiOperation({ summary: "Quanto ho donato ogni anno: donazioni dichiarate e confermate (SOS-08 AC-07)" })
  @ApiOkResponse({ type: [TotaleAnnoRisposta] })
  riepiloghi(@IdentitaCorrente() chi: Identita): Promise<TotaleAnnoRisposta[]> {
    return this.riepilogo.totaliPerAnno(chi.id);
  }

  @Post("segnalazioni")
  @HttpCode(204)
  @ApiOperation({ summary: "Segnala un errore all'amministratore (SOS-08 AC-03)" })
  @ApiNoContentResponse()
  async segnala(@IdentitaCorrente() chi: Identita, @Body() { testo, donazioneId }: SegnalazioneDto): Promise<void> {
    if (donazioneId) await this.donazioni.mia(donazioneId, chi);
    await this.riepilogo.segnala(chi.id, "errore_segnalato", testo.trim(), donazioneId ?? null);
  }

  @Post("richieste-certificazione")
  @HttpCode(204)
  @ApiOperation({ summary: "Chiede una copia della certificazione di un anno (SOS-08 AC-04)" })
  @ApiNoContentResponse()
  async certificazione(@IdentitaCorrente() chi: Identita, @Body() { anno }: RichiestaCertificazioneDto): Promise<void> {
    const descrizione = `Copia della certificazione del ${anno}.`;
    if (!(await this.riepilogo.giaRichiesta(chi.id, "copia_certificazione", descrizione))) await this.riepilogo.segnala(chi.id, "copia_certificazione", descrizione, null);
  }
}

// Adozioni, crediti e segnalazioni per l'amministratore (AMM-03, AMM-07).
@ApiTags("donazioni")
@ApiBearerAuth()
@Ruoli("amministratore")
@Controller()
export class GestioneSostegniController {
  constructor(
    private readonly adozioni: ServizioAdozioni,
    private readonly crediti: ServizioCrediti,
    private readonly riepilogo: RepositoryRiepilogo,
  ) {}

  @Get("adozioni")
  @ApiOperation({ summary: "Le adozioni con le annualità; anche solo quelle non rinnovate (AMM-03 AC-06)" })
  @ApiOkResponse({ type: PaginaAdozioniRisposta })
  async elencaAdozioni(@Query() { page, pageSize, stato, nonRinnovate, dal, al }: ElencoAdozioniDto): Promise<PaginaAdozioniRisposta> {
    const { totale, righe } = await this.adozioni.elenca({ stato, nonRinnovate, dal, al }, page, pageSize);
    return { items: righe.map(adozioneAmministratore), page, pageSize, totalItems: totale };
  }

  @Get("adozioni/csv")
  @ApiOperation({ summary: "Lo stesso elenco, intero, in un file CSV per Excel (FR-REP-01)" })
  @RispostaCsv()
  async csvAdozioni(@Query() { stato, nonRinnovate, dal, al }: ElencoAdozioniDto): Promise<StreamableFile> {
    return fileCsv(
      "adozioni",
      ["Bambino", "Codice", "Sostenitore", "Email", "Inizio", "Fine", "Importo annuale in euro", "Anni", "Motivo della chiusura"],
      (pagina, quante) => this.adozioni.elenca({ stato, nonRinnovate, dal, al }, pagina, quante),
      (r) => {
        const a = adozioneAmministratore(r);
        return [a.nomeBambino, a.codiceBambino, a.sostenitore, a.email, giornoCsv(a.inizio), giornoCsv(a.fine), euroCsv(a.importoAnnualeCentesimi), a.annualita.map((x) => `${x.anno} ${x.stato.replace("_", " ")}`).join(", "), a.motivoChiusura];
      },
    );
  }

  @Get("adozioni/:id/annualita")
  @ApiOperation({ summary: "Gli anni di un'adozione: pagati, in attesa, non rinnovati" })
  @ApiOkResponse({ type: [AnnualitaRisposta] })
  async annualita(@Param("id", ID) id: string): Promise<AnnualitaRisposta[]> {
    return adozioneAmministratore(await this.adozioni.trova(id)).annualita;
  }

  @Post("adozioni/:id/chiusura")
  @HttpCode(200)
  @ApiOperation({ summary: "Chiude l'adozione con data e motivo: il bambino torna disponibile (AMM-03 AC-01)" })
  @ApiOkResponse({ type: AdozioneAmministratoreRisposta })
  @ApiConflictResponse({ description: "Adozione già chiusa" })
  async chiudi(@IdentitaCorrente() chi: Identita, @Param("id", ID) id: string, @Body() { data, motivo }: ChiusuraDto): Promise<AdozioneAmministratoreRisposta> {
    return adozioneAmministratore(await this.adozioni.chiudi(id, data, motivo, chi.id));
  }

  @Get("crediti")
  @ApiOperation({ summary: "I crediti solidali, dal più vicino alla scadenza" })
  @ApiOkResponse({ type: PaginaCreditiRisposta })
  async elencaCrediti(@Query() { page, pageSize, stato }: ElencoCreditiDto): Promise<PaginaCreditiRisposta> {
    const { totale, righe } = await this.crediti.elenca(stato, page, pageSize);
    return { items: righe.map(creditoAmministratore), page, pageSize, totalItems: totale };
  }

  @Get("segnalazioni")
  @ApiOperation({ summary: "Quello che l'amministratore deve controllare: differenze di importo, errori segnalati, copie della certificazione" })
  @ApiOkResponse({ type: PaginaSegnalazioniRisposta })
  async segnalazioni(@Query() { page, pageSize }: ParametriPaginazione): Promise<PaginaSegnalazioniRisposta> {
    const { totale, righe } = await this.riepilogo.segnalazioni("aperta", page, pageSize);
    const items = righe.map(({ id, tipo, descrizione, creato_il, persona }) => ({ id, tipo, descrizione, creataIl: creato_il.toISOString(), persona: persona && `${persona.nome ?? ""} ${persona.cognome ?? ""}`.trim(), email: persona?.email ?? null }));
    return { items, page, pageSize, totalItems: totale };
  }

  @Post("segnalazioni/:id/chiusura")
  @HttpCode(204)
  @ApiOperation({ summary: "Segna la segnalazione come risolta" })
  @ApiNoContentResponse()
  async chiudiSegnalazione(@IdentitaCorrente() chi: Identita, @Param("id", ID) id: string): Promise<void> {
    if (!(await this.riepilogo.chiudiSegnalazione(id, chi.id))) throw new NotFoundException("Segnalazione non trovata o già chiusa.");
  }
}
