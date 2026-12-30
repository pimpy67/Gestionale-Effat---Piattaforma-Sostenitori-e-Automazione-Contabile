import { Body, Controller, Delete, Get, NotFoundException, Param, Patch } from "@nestjs/common";
import { ApiBadRequestResponse, ApiBearerAuth, ApiNotFoundResponse, ApiOkResponse, ApiOperation, ApiProperty, ApiTags } from "@nestjs/swagger";
import { Type } from "class-transformer";
import { ArrayMaxSize, ArrayNotEmpty, IsArray, IsString, Matches, MaxLength, ValidateNested } from "class-validator";
import { ErroreValidazione } from "../../../comune/errori/errore-validazione";
import { IdentitaCorrente, Ruoli } from "../../../comune/sicurezza/decoratori";
import type { Identita } from "../../../comune/sicurezza/identita";
import { erroriModello, MODELLI, type Modello, parole } from "../../notifiche/dominio/modelli";
import { RepositoryImpostazioni, type TestoScritto } from "../dati/repository-impostazioni";
import { DEFINIZIONI, erroreValore, GRUPPI, TIPI } from "../dominio/impostazioni";

export class ImpostazioneRisposta {
  @ApiProperty({ example: "bonifico.decadenza" }) chiave!: string;
  @ApiProperty({ enum: GRUPPI }) gruppo!: string;
  @ApiProperty({ enum: TIPI }) tipo!: string;
  @ApiProperty({ type: String, example: "30", description: "Un numero, un giorno \"MM-GG\", \"si\" o \"no\", oppure una delle scelte; per un elenco di email, una per riga" }) valore!: string;
  @ApiProperty({ type: String }) predefinito!: string;
  @ApiProperty({ type: Number, nullable: true }) minimo!: number | null;
  @ApiProperty({ type: Number, nullable: true }) massimo!: number | null;
  @ApiProperty({ type: [String] }) scelte!: string[];
}

class ValoreDto {
  @ApiProperty({ example: "bonifico.decadenza" }) @IsString() @MaxLength(100) chiave!: string;
  @ApiProperty({ example: "45" }) @IsString() @MaxLength(6000) valore!: string;
}
export class SalvaImpostazioniDto {
  @ApiProperty({ type: [ValoreDto] }) @IsArray() @ArrayNotEmpty() @ArrayMaxSize(50) @ValidateNested({ each: true }) @Type(() => ValoreDto) valori!: ValoreDto[];
}

export class TestoEmailRisposta {
  @ApiProperty({ example: "conferma-donazione" }) modello!: string;
  @ApiProperty({ description: "Quando parte l'email" }) quando!: string;
  @ApiProperty() oggetto!: string;
  @ApiProperty() testo!: string;
  @ApiProperty({ type: [String], description: "Le parole fra doppie graffe che il gestionale sostituisce" }) parole!: string[];
  @ApiProperty({ type: [String], description: "Quelle che nel testo devono restare" }) obbligatorie!: string[];
  @ApiProperty({ description: "true se il testo non è quello iniziale" }) modificato!: boolean;
}
export class SalvaTestoEmailDto {
  @ApiProperty() @IsString() @Matches(/\S/, { message: "Scrivi l'oggetto." }) @Matches(/^[^\r\n]*$/, { message: "L'oggetto sta su una riga sola." }) @MaxLength(150, { message: "L'oggetto può avere al massimo 150 caratteri." }) oggetto!: string;
  @ApiProperty() @IsString() @Matches(/\S/, { message: "Scrivi il testo." }) @MaxLength(5000, { message: "Il testo può avere al massimo 5000 caratteri." }) testo!: string;
}

// Le impostazioni che l'amministratore cambia senza interventi tecnici (AMM-08, FR-IMP-01).
@ApiTags("impostazioni")
@ApiBearerAuth()
@Ruoli("amministratore")
@Controller("impostazioni")
export class ImpostazioniController {
  constructor(private readonly repository: RepositoryImpostazioni) {}

  @Get()
  @ApiOperation({ summary: "Giorni, scadenze, visibilità e avvisi, con i valori predefiniti" })
  @ApiOkResponse({ type: [ImpostazioneRisposta] })
  async elenca(): Promise<ImpostazioneRisposta[]> {
    const scelte = await this.repository.scelte();
    return DEFINIZIONI.map((d) => ({
      chiave: d.chiave,
      gruppo: d.gruppo,
      tipo: d.tipo,
      valore: scelte.get(d.chiave) ?? d.predefinito,
      predefinito: d.predefinito,
      minimo: "minimo" in d ? d.minimo : null,
      massimo: "massimo" in d ? d.massimo : null,
      scelte: "scelte" in d ? [...d.scelte] : [],
    }));
  }

  @Patch()
  @ApiOperation({ summary: "Cambia una o più impostazioni; o si salvano tutte, o nessuna. Ogni cambio resta nel registro" })
  @ApiOkResponse({ type: [ImpostazioneRisposta] })
  @ApiBadRequestResponse({ description: "Valore fuori dai limiti, valori che non stanno insieme, o dato protetto (AC-02)" })
  async salva(@IdentitaCorrente() chi: Identita, @Body() { valori }: SalvaImpostazioniDto): Promise<ImpostazioneRisposta[]> {
    const errori = valori.flatMap(({ chiave, valore }) => {
      const messaggio = erroreValore(chiave, valore);
      return messaggio ? [{ campo: chiave, messaggio }] : [];
    });
    if (errori.length) throw new ErroreValidazione(errori);
    const insieme = await this.repository.salva(valori, chi.id);
    if (insieme.length) throw new ErroreValidazione(insieme);
    return this.elenca();
  }

  @Get("email")
  @ApiOperation({ summary: "I testi delle email" })
  @ApiOkResponse({ type: [TestoEmailRisposta] })
  async email(): Promise<TestoEmailRisposta[]> {
    const scritti = await this.repository.testiEmail();
    return (Object.keys(MODELLI) as Modello[]).map((m) => testoRisposta(m, scritti.get(m) ?? null));
  }

  @Patch("email/:modello")
  @ApiOperation({ summary: "Cambia oggetto e testo di un'email: vale dalle prossime" })
  @ApiOkResponse({ type: TestoEmailRisposta })
  @ApiBadRequestResponse({ description: "Manca una parola obbligatoria, per esempio il link, o ce n'è una sconosciuta" })
  @ApiNotFoundResponse()
  async salvaEmail(@IdentitaCorrente() chi: Identita, @Param("modello") nome: string, @Body() { oggetto, testo }: SalvaTestoEmailDto): Promise<TestoEmailRisposta> {
    const modello = trova(nome);
    const nuovo = { oggetto: oggetto.trim(), testo: testo.replace(/\r\n/g, "\n").trim() };
    const errori = erroriModello(modello, nuovo);
    if (errori.length) throw new ErroreValidazione(errori);
    await this.repository.salvaTestoEmail(modello, nuovo, MODELLI[modello], chi.id);
    return testoRisposta(modello, nuovo);
  }

  @Delete("email/:modello")
  @ApiOperation({ summary: "Rimette il testo iniziale" })
  @ApiOkResponse({ type: TestoEmailRisposta })
  @ApiNotFoundResponse()
  async ripristinaEmail(@IdentitaCorrente() chi: Identita, @Param("modello") nome: string): Promise<TestoEmailRisposta> {
    const modello = trova(nome);
    await this.repository.salvaTestoEmail(modello, null, MODELLI[modello], chi.id);
    return testoRisposta(modello, null);
  }
}

function trova(nome: string): Modello {
  if (!Object.hasOwn(MODELLI, nome)) throw new NotFoundException("Questa email non esiste.");
  return nome as Modello;
}

function testoRisposta(modello: Modello, scritto: TestoScritto | null): TestoEmailRisposta {
  const iniziale = MODELLI[modello];
  const { oggetto, testo } = scritto ?? iniziale;
  return { modello, quando: iniziale.quando, oggetto, testo, parole: parole(iniziale), obbligatorie: [...iniziale.obbligatorie], modificato: oggetto !== iniziale.oggetto || testo !== iniziale.testo };
}
