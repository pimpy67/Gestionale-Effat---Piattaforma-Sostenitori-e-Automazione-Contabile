import { ApiProperty, ApiPropertyOptional, OmitType, PartialType } from "@nestjs/swagger";
import { ArrayMaxSize, ArrayUnique, IsArray, IsIn, IsInt, IsOptional, IsString, IsUUID, Length, Matches, Max, MaxLength, Min } from "class-validator";
import { ElencoPeriodoDto } from "../../../comune/elenchi/periodo-dto";
import { STATI_RICHIESTA, type StatoRichiesta } from "../dominio/richieste";
import { STATI_TAPPA, TAPPE } from "../dominio/percorso";

const IMPORTO = { message: "Il costo è un importo maggiore di zero." };

export class CreaRichiestaDto {
  @ApiPropertyOptional({ description: "Il bambino che riceve l'aiuto; in alternativa famigliaId" })
  @IsOptional()
  @IsUUID(undefined, { message: "Il bambino non è valido." })
  bambinoId?: string;

  @ApiPropertyOptional({ description: "La famiglia che riceve l'aiuto; in alternativa bambinoId" })
  @IsOptional()
  @IsUUID(undefined, { message: "La famiglia non è valida." })
  famigliaId?: string;

  @ApiProperty({ description: "Una categoria di tipo richiesta_personale" })
  @IsUUID(undefined, { message: "Scegli la categoria." })
  categoriaId!: string;

  @ApiProperty({ example: "La scuola di Joseph" })
  @IsString({ message: "Il titolo è obbligatorio." })
  @Matches(/\S/, { message: "Il titolo è obbligatorio." })
  @MaxLength(150, { message: "Il titolo può avere al massimo 150 caratteri." })
  titolo!: string;

  @ApiProperty({ description: "La storia per la vetrina, mai la diagnosi (FR-CAT-01). In bozza può essere ancora vuota" })
  @IsString({ message: "La storia non è valida." })
  @MaxLength(5000, { message: "La storia può avere al massimo 5000 caratteri." })
  storia!: string;

  @ApiProperty({ example: 18000, description: "In centesimi; il listino è solo il valore iniziale (FR-INT-04)" })
  @IsInt(IMPORTO)
  @Min(1, IMPORTO)
  @Max(2_147_483_647, { message: "Il costo è troppo alto." })
  costoCentesimi!: number;
}

// Il beneficiario non si cambia: se è sbagliato si cancella la bozza. I campi non inviati restano come sono, null è rifiutato.
export class AggiornaRichiestaDto extends PartialType(OmitType(CreaRichiestaDto, ["bambinoId", "famigliaId"] as const), { skipNullProperties: false }) {}

export class ElencoRichiesteDto extends ElencoPeriodoDto {
  @ApiPropertyOptional() @IsOptional() @IsUUID(undefined, { message: "La categoria non è valida." }) categoriaId?: string;

  @ApiPropertyOptional({ enum: STATI_RICHIESTA })
  @IsOptional()
  @IsIn(STATI_RICHIESTA, { message: "Lo stato non è valido." })
  stato?: StatoRichiesta;

  @ApiPropertyOptional({ example: "BAM-0215", description: "Solo le richieste di questo bambino o di questa famiglia" })
  @IsOptional()
  @Matches(/^(BAM|FAM)-\d{4,}$/, { message: "Il codice non è valido." })
  beneficiario?: string;
}

export class CercaBeneficiariDto {
  @ApiProperty({ example: "Joseph Lira", description: "Nome, codice o villaggio" })
  @IsString()
  @Length(2, 100, { message: "Scrivi almeno 2 lettere." })
  testo!: string;
}

const TIPI_BENEFICIARIO = ["bambino", "famiglia"] as const;

export class BeneficiarioRisposta {
  @ApiProperty({ enum: TIPI_BENEFICIARIO }) tipo!: (typeof TIPI_BENEFICIARIO)[number];
  @ApiProperty({ type: String }) id!: string;
  @ApiProperty({ type: String, nullable: true, example: "BAM-0215" }) codice!: string | null;
  @ApiProperty({ type: String, nullable: true, description: "Nome del bambino, oppure genitore o tutore della famiglia. Il volontario non vede il cognome, né il genitore o tutore (null)" }) nome!: string | null;
}

export class CandidatoRisposta extends BeneficiarioRisposta {
  @ApiProperty({ type: String }) villaggio!: string;
  @ApiProperty({ type: String, nullable: true, example: "2016-03-14", description: "Solo per i bambini, e solo per l'amministratore" }) dataNascita!: string | null;
  @ApiProperty({ type: Number, nullable: true, example: 10, description: "Solo per i bambini: con codice e villaggio distingue chi ha lo stesso nome" }) eta!: number | null;
}

export class CategoriaBreveRisposta {
  @ApiProperty({ type: String }) id!: string;
  @ApiProperty({ type: String }) nome!: string;
}

export class RichiestaRisposta {
  @ApiProperty({ type: String }) id!: string;
  @ApiProperty({ type: String, nullable: true, example: "RIC-0042", description: "Arriva all'approvazione (FR-COD-01)" }) codice!: string | null;
  @ApiProperty({ enum: STATI_RICHIESTA }) stato!: StatoRichiesta;
  @ApiProperty({ type: String }) titolo!: string;
  @ApiProperty({ type: String }) storia!: string;
  @ApiProperty({ type: Number }) costoCentesimi!: number;
  @ApiProperty({ type: String, nullable: true, description: "La bozza è da correggere, con questa nota dell'amministratore; null = da approvare" }) notaRimando!: string | null;
  @ApiProperty({ type: CategoriaBreveRisposta }) categoria!: CategoriaBreveRisposta;
  @ApiProperty({ type: BeneficiarioRisposta }) beneficiario!: BeneficiarioRisposta;
  @ApiProperty({ type: String, description: "La famiglia del beneficiario, per aprirne la scheda" }) famigliaId!: string;
  @ApiProperty({ type: String }) creatoIl!: string;
  @ApiProperty({ type: Boolean, description: "Chi legge può cancellarla: è una bozza, e il volontario l'ha creata lui" }) cancellabile!: boolean;
}

export class RimandoDto {
  @ApiProperty({ example: "Aggiungi quanto manca per la divisa.", description: "Che cosa deve correggere il volontario" })
  @IsString({ message: "Scrivi che cosa va corretto." })
  @Matches(/\S/, { message: "Scrivi che cosa va corretto." })
  @MaxLength(1000, { message: "La nota può avere al massimo 1000 caratteri." })
  nota!: string;
}

export class ScegliFotoDto {
  @ApiProperty({ type: [String], description: "Id delle foto nell'ordine della vetrina: la prima è la copertina. Vuoto = nessuna foto" })
  @IsArray()
  @ArrayMaxSize(20, { message: "Si possono scegliere al massimo 20 foto." })
  @ArrayUnique({ message: "La stessa foto è stata scelta due volte." })
  @IsUUID(undefined, { each: true, message: "Una foto non è valida." })
  contenutoIds!: string[];
}

export class FotoSceglibileRisposta {
  @ApiProperty({ type: String, description: "Id del contenuto: l'immagine si apre con /media/{id}" }) id!: string;
  @ApiProperty({ type: Number, nullable: true, description: "Posizione in vetrina; null se non è scelta" }) posizione!: number | null;
}

export class FotoRichiestaRisposta {
  @ApiProperty({ type: Boolean, description: "Senza consenso della famiglia la richiesta va in vetrina senza foto" }) consensoPubblicazione!: boolean;
  @ApiProperty({ type: [FotoSceglibileRisposta], description: "Tutte le foto pubbliche del beneficiario, scelte e non scelte" }) foto!: FotoSceglibileRisposta[];
}

export class ElencoRichiesteRisposta {
  @ApiProperty({ type: [RichiestaRisposta] }) items!: RichiestaRisposta[];
  @ApiProperty() page!: number;
  @ApiProperty() pageSize!: number;
  @ApiProperty() totalItems!: number;
}

export class TappaRisposta {
  @ApiProperty({ enum: TAPPE }) tappa!: string;
  @ApiProperty({ enum: STATI_TAPPA, description: "«adesso» è ogni tappa che si può fare oggi: possono essere due" }) stato!: string;
  @ApiProperty({ type: String, nullable: true }) il!: string | null;
}
export class PercorsoRisposta {
  @ApiProperty({ type: [TappaRisposta] }) tappe!: TappaRisposta[];
  @ApiProperty({ description: "Bonifici promessi, senza quietanza" }) impegni!: number;
  @ApiProperty({ type: String, nullable: true }) interventoId!: string | null;
  @ApiProperty({ description: "Le prove richieste" }) prove!: number;
  @ApiProperty() proveFatte!: number;
  @ApiProperty({ type: String, nullable: true, description: "Il codice del bambino, se la richiesta ha aperto un'adozione" }) bambinoAdottato!: string | null;
}
