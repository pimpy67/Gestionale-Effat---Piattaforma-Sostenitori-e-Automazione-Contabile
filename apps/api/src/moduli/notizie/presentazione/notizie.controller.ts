import { Body, Controller, Delete, Get, HttpCode, NotFoundException, Param, ParseUUIDPipe, Patch, Post } from "@nestjs/common";
import { ApiBearerAuth, ApiCreatedResponse, ApiNoContentResponse, ApiNotFoundResponse, ApiOkResponse, ApiOperation, ApiTags } from "@nestjs/swagger";
import type { Notizia } from "@prisma/client";
import { IdentitaCorrente, Ruoli } from "../../../comune/sicurezza/decoratori";
import type { Identita } from "../../../comune/sicurezza/identita";
import { oggiInItalia } from "../../famiglie/dominio/uscita";
import { RepositoryNotizie } from "../dati/repository-notizie";
import { AggiornaNotiziaDto, CreaNotiziaDto, NotiziaRisposta } from "./dto";

const NON_TROVATA = "Notizia non trovata.";

// Avvisi dell'associazione e collegamenti alle newsletter (FR-INF-01): li legge chiunque sia entrato, ospiti
// compresi; li scrive l'amministratore. La newsletter resta in VERIF!CO: qui c'è solo il collegamento.
@ApiTags("notizie")
@ApiBearerAuth()
@Controller("notizie")
export class NotizieController {
  constructor(private readonly repository: RepositoryNotizie) {}

  @Get()
  @ApiOperation({ summary: "Le notizie da mostrare oggi, le più recenti per prime" })
  @ApiOkResponse({ type: [NotiziaRisposta] })
  async elenca(): Promise<NotiziaRisposta[]> {
    return (await this.repository.elenca(new Date(oggiInItalia(new Date())))).map(notiziaRisposta);
  }

  @Get("tutte")
  @Ruoli("amministratore")
  @ApiOperation({ summary: "Tutte le notizie, anche quelle finite" })
  @ApiOkResponse({ type: [NotiziaRisposta] })
  async tutte(): Promise<NotiziaRisposta[]> {
    return (await this.repository.elenca()).map(notiziaRisposta);
  }

  @Post()
  @Ruoli("amministratore")
  @ApiOperation({ summary: "Pubblica una notizia" })
  @ApiCreatedResponse({ type: NotiziaRisposta })
  async crea(@IdentitaCorrente() autore: Identita, @Body() dati: CreaNotiziaDto): Promise<NotiziaRisposta> {
    const { titolo, testo, link, fineIl } = dati;
    return notiziaRisposta(await this.repository.crea({ titolo: titolo.trim(), testo: testo.trim(), link_newsletter: link ?? null, fine_il: comeData(fineIl) ?? null }, autore.id));
  }

  @Patch(":id")
  @Ruoli("amministratore")
  @ApiOperation({ summary: "Corregge una notizia; ogni cambiamento va nel registro" })
  @ApiOkResponse({ type: NotiziaRisposta })
  @ApiNotFoundResponse()
  async aggiorna(@IdentitaCorrente() autore: Identita, @Param("id", ParseUUIDPipe) id: string, @Body() dati: AggiornaNotiziaDto): Promise<NotiziaRisposta> {
    const { titolo, testo, link, fineIl } = dati;
    const notizia = await this.repository.aggiorna(id, { titolo: titolo?.trim(), testo: testo?.trim(), link_newsletter: link, fine_il: comeData(fineIl) }, autore.id);
    if (!notizia) throw new NotFoundException(NON_TROVATA);
    return notiziaRisposta(notizia);
  }

  @Delete(":id")
  @Ruoli("amministratore")
  @HttpCode(204)
  @ApiOperation({ summary: "Cancella una notizia" })
  @ApiNoContentResponse()
  @ApiNotFoundResponse()
  async cancella(@IdentitaCorrente() autore: Identita, @Param("id", ParseUUIDPipe) id: string): Promise<void> {
    if (!(await this.repository.cancella(id, autore.id))) throw new NotFoundException(NON_TROVATA);
  }
}

// undefined = campo non inviato, null = da svuotare.
const comeData = (testo: string | null | undefined): Date | null | undefined => (testo ? new Date(testo) : (testo as null | undefined));

function notiziaRisposta(n: Notizia): NotiziaRisposta {
  return {
    id: n.id,
    titolo: n.titolo,
    testo: n.testo,
    link: n.link_newsletter,
    pubblicataIl: n.pubblicata_il.toISOString(),
    fineIl: n.fine_il?.toISOString().slice(0, 10) ?? null,
  };
}
