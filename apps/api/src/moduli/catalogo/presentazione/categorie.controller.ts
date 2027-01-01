import { BadRequestException, Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post, Query, HttpCode, HttpStatus, UploadedFile, UseInterceptors } from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { ApiBearerAuth, ApiBody, ApiConsumes, ApiCreatedResponse, ApiNoContentResponse, ApiNotFoundResponse, ApiOkResponse, ApiOperation, ApiTags } from "@nestjs/swagger";
import { IdentitaCorrente, Permesso, Ruoli } from "../../../comune/sicurezza/decoratori";
import { FontePermessi, type Identita } from "../../../comune/sicurezza/identita";
import { CategoriaConVoci } from "../dati/repository-categorie";
import { DIMENSIONE_MASSIMA_SCANSIONE } from "../../famiglie/dominio/scansione";
import { oggiInItalia } from "../../famiglie/dominio/uscita";
import { ServizioCategorie } from "../applicazione/servizio-categorie";
import { ServizioFotoCategorie } from "../applicazione/servizio-foto-categorie";
import { idFoto, inEvidenza } from "../dominio/vetrina-categoria";
import { AggiornaCategoriaDto, AggiornaVoceChecklistDto, CaricaFotoCategoriaDto, CategoriaRisposta, CreaCategoriaDto, ElencoCategorieDto, VoceChecklistDto } from "./dto";

// Categorie e checklist del catalogo (PRD FR-CAT-01, FR-INT-03, FR-INT-04, v3.5).
// Lettura per tutti (ospiti compresi); scrittura per l'amministratore e il volontario abilitato a preparare richieste.
@ApiTags("categorie")
@ApiBearerAuth()
@Controller("categorie")
export class CategorieController {
  constructor(
    private readonly servizio: ServizioCategorie,
    private readonly permessi: FontePermessi,
    private readonly foto: ServizioFotoCategorie,
  ) {}

  @Get()
  @ApiOperation({ summary: "Categorie con la loro checklist. Le nascoste le vede solo chi le gestisce." })
  @ApiOkResponse({ type: [CategoriaRisposta] })
  async elenca(@Query() parametri: ElencoCategorieDto, @IdentitaCorrente() identita: Identita): Promise<CategoriaRisposta[]> {
    const nascoste = parametri.nascoste === true && (await this.gestisce(identita));
    const righe = await this.servizio.elenca(nascoste);
    return righe.map(categoriaRisposta);
  }

  // Come PermessoGuard, ma qui la rotta è aperta a tutti: cambia solo cosa si vede.
  private async gestisce(identita: Identita): Promise<boolean> {
    if (identita.ruoli.includes("amministratore")) return true;
    return identita.tipo === "utente" && identita.ruoli.includes("volontario") && this.permessi.haPermesso(identita.id, "prepara_richieste");
  }

  @Post()
  @Ruoli("amministratore", "volontario")
  @Permesso("prepara_richieste")
  @ApiOperation({ summary: "Crea una categoria. Il costo di listino vale per le richieste nuove." })
  @ApiCreatedResponse({ type: CategoriaRisposta })
  async crea(@Body() dati: CreaCategoriaDto, @IdentitaCorrente() identita: Identita): Promise<CategoriaRisposta> {
    const riga = await this.servizio.crea(
      {
        nome: dati.nome,
        tipo: dati.tipo,
        gruppo: dati.gruppo,
        costoListinoCentesimi: dati.costoListinoCentesimi,
        capitoloId: dati.capitoloId,
        inVetrina: dati.inVetrina,
        adozione: dati.adozione,
        frase: testo(dati.frase),
        inEvidenzaFinoAl: comeData(dati.inEvidenzaFinoAl),
      },
      identita.id,
    );
    return categoriaRisposta(riga);
  }

  @Patch(":id")
  @Ruoli("amministratore", "volontario")
  @Permesso("prepara_richieste")
  @ApiOperation({ summary: "Modifica una categoria; ogni campo cambiato va nel registro delle modifiche." })
  @ApiOkResponse({ type: CategoriaRisposta })
  async aggiorna(@Param("id") id: string, @Body() dati: AggiornaCategoriaDto, @IdentitaCorrente() identita: Identita): Promise<CategoriaRisposta> {
    const riga = await this.servizio.aggiorna(
      id,
      {
        nome: dati.nome,
        tipo: dati.tipo,
        gruppo: dati.gruppo,
        costoListinoCentesimi: dati.costoListinoCentesimi,
        capitoloId: dati.capitoloId,
        inVetrina: dati.inVetrina,
        adozione: dati.adozione,
        frase: testo(dati.frase),
        inEvidenzaFinoAl: comeData(dati.inEvidenzaFinoAl),
      },
      identita.id,
    );
    return categoriaRisposta(riga);
  }

  // Cancellare solo se la categoria non è mai stata usata; altrimenti si nasconde (inVetrina a false).
  @Delete(":id")
  @HttpCode(HttpStatus.NO_CONTENT)
  @Ruoli("amministratore", "volontario")
  @Permesso("prepara_richieste")
  @ApiOperation({ summary: "Cancella una categoria, solo se non è mai stata usata." })
  async elimina(@Param("id") id: string, @IdentitaCorrente() identita: Identita): Promise<void> {
    await this.servizio.elimina(id, identita.id);
  }

  @Post(":id/foto")
  @HttpCode(HttpStatus.NO_CONTENT)
  @Ruoli("amministratore", "volontario")
  @Permesso("prepara_richieste")
  @ApiOperation({ summary: "Mette o sostituisce la foto della categoria (JPG o PNG, fino a 10 MB) (FR-CAT-02)." })
  @ApiConsumes("multipart/form-data")
  @ApiBody({
    schema: {
      type: "object",
      required: ["file", "conLiberatoria"],
      properties: {
        file: { type: "string", format: "binary", description: "Foto: JPG o PNG, fino a 10 MB" },
        conLiberatoria: { type: "string", enum: ["true"], description: "Conferma che c'è la liberatoria di tutte le persone riconoscibili" },
      },
    },
  })
  @ApiNoContentResponse()
  @ApiNotFoundResponse()
  @UseInterceptors(FileInterceptor("file", { limits: { fileSize: DIMENSIONE_MASSIMA_SCANSIONE, files: 1 } }))
  async caricaFoto(
    @Param("id", ParseUUIDPipe) id: string,
    @UploadedFile() file: { buffer: Buffer } | undefined,
    @Body() _conferma: CaricaFotoCategoriaDto,
    @IdentitaCorrente() identita: Identita,
  ): Promise<void> {
    if (!file) throw new BadRequestException("Manca la foto.");
    await this.foto.carica(id, file.buffer, identita.id);
  }

  @Delete(":id/foto")
  @HttpCode(HttpStatus.NO_CONTENT)
  @Ruoli("amministratore", "volontario")
  @Permesso("prepara_richieste")
  @ApiOperation({ summary: "Toglie la foto dalla categoria (FR-CAT-02)." })
  @ApiNoContentResponse()
  @ApiNotFoundResponse()
  async togliFoto(@Param("id", ParseUUIDPipe) id: string, @IdentitaCorrente() identita: Identita): Promise<void> {
    await this.foto.togli(id, identita.id);
  }

  @Post(":id/voci-checklist")
  @Ruoli("amministratore", "volontario")
  @Permesso("prepara_richieste")
  @ApiOperation({ summary: "Aggiunge una prova alla checklist della categoria; vale per gli interventi nuovi." })
  async creaVoce(@Param("id") id: string, @Body() dati: VoceChecklistDto, @IdentitaCorrente() identita: Identita) {
    return this.servizio.creaVoce(id, dati, identita.id);
  }

  @Patch(":id/voci-checklist/:voceId")
  @Ruoli("amministratore", "volontario")
  @Permesso("prepara_richieste")
  @ApiOperation({ summary: "Modifica una voce della checklist; vale per gli interventi nuovi." })
  async aggiornaVoce(
    @Param("id") id: string,
    @Param("voceId") voceId: string,
    @Body() dati: AggiornaVoceChecklistDto,
    @IdentitaCorrente() identita: Identita,
  ) {
    return this.servizio.aggiornaVoce(id, voceId, dati, identita.id);
  }

  @Delete(":id/voci-checklist/:voceId")
  @HttpCode(HttpStatus.NO_CONTENT)
  @Ruoli("amministratore", "volontario")
  @Permesso("prepara_richieste")
  @ApiOperation({ summary: "Cancella una voce della checklist, solo se nessuna prova la usa." })
  async eliminaVoce(@Param("id") id: string, @Param("voceId") voceId: string, @IdentitaCorrente() identita: Identita): Promise<void> {
    await this.servizio.eliminaVoce(id, voceId, identita.id);
  }
}

// undefined = campo non inviato, null = da togliere.
const testo = (valore: string | null | undefined) => (valore === undefined ? undefined : valore?.trim() || null);
const comeData = (valore: string | null | undefined) => (valore ? new Date(valore) : valore) as Date | null | undefined;

function categoriaRisposta(riga: CategoriaConVoci): CategoriaRisposta {
  return {
    id: riga.id,
    nome: riga.nome,
    tipo: riga.tipo,
    gruppo: riga.gruppo,
    costoListinoCentesimi: riga.costo_listino_centesimi,
    capitoloId: riga.capitolo_id,
    inVetrina: riga.in_vetrina,
    adozione: riga.adozione,
    frase: riga.frase,
    fotoId: idFoto(riga.percorso_foto),
    inEvidenzaFinoAl: riga.in_evidenza_fino_al?.toISOString().slice(0, 10) ?? null,
    inEvidenza: inEvidenza(riga.in_evidenza_fino_al, oggiInItalia(new Date())),
    vociChecklist: riga.voci_checklist.map((v) => ({ id: v.id, nome: v.nome, ordine: v.ordine })),
  };
}
