import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { Transform, Type } from "class-transformer";
import { ArrayMaxSize, IsArray, IsBoolean, IsIn, IsInt, IsOptional, IsString, IsUUID, Length, Matches, Max, Min, ValidateIf, ValidateNested } from "class-validator";
import { ParametriPaginazione } from "../../../comune/paginazione/paginazione";

// Parametri del link firmato: sono gli stessi che la firma ha coperto (chi, scadenza, firma).
export class FileMediaDto {
  @ApiProperty({ format: "uuid", description: "Chi ha chiesto il link." })
  @IsUUID()
  chi!: string;

  @ApiProperty({ description: "Scadenza in millisecondi dall'epoca Unix." })
  @Type(() => Number)
  @IsInt()
  scadenza!: number;

  @ApiProperty({ description: "Firma HMAC-SHA256 del link, in base64url." })
  @IsString()
  @Length(1, 200)
  firma!: string;
}

export class LinkMediaRisposta {
  @ApiProperty({ description: "Indirizzo da mettere nell'immagine. Vale 10 minuti." })
  url!: string;

  @ApiProperty({ format: "date-time" })
  scadeAlle!: string;
}

const GIORNO = /^\d{4}-\d{2}-\d{2}$/;
const DATA = { format: "date", example: "2026-08-06", description: "A quando si riferisce (FR-FOTO-02). Senza, vale il giorno del caricamento." } as const;

// Le pagelle si caricano con il solo file e, se serve, la loro data.
export class DataContenutoDto {
  @ApiPropertyOptional(DATA)
  @IsOptional()
  @Matches(GIORNO, { message: "La data deve essere nel formato AAAA-MM-GG." })
  data?: string;
}

export class VotoPagellaDto {
  @ApiProperty({ maxLength: 80 })
  @IsString()
  @Length(1, 80, { message: "Scrivi il nome di ogni materia." })
  @Matches(/\S/, { message: "Scrivi il nome di ogni materia." })
  materia!: string;

  @ApiProperty({ minimum: 0, maximum: 1000 })
  @IsInt({ message: "Il voto deve essere un numero intero." })
  @Min(0)
  @Max(1000)
  voto!: number;

  @ApiProperty({ minimum: 1, maximum: 1000 })
  @IsInt({ message: "Il massimo deve essere un numero intero." })
  @Min(1)
  @Max(1000)
  massimo!: number;
}

// I dati letti dalla pagella. Il totale non si scrive: è la somma dei voti.
export class PagellaDto {
  @ApiProperty({ minimum: 2000 })
  @IsInt({ message: "L'anno deve essere un numero." })
  @Min(2000, { message: "Controlla l'anno della pagella." })
  @Max(2100, { message: "Controlla l'anno della pagella." })
  anno!: number;

  @ApiProperty({ enum: [1, 2, 3] })
  @IsIn([1, 2, 3], { message: "Il trimestre deve essere 1, 2 o 3." })
  trimestre!: number;

  @ApiPropertyOptional({ type: String, nullable: true, maxLength: 40 })
  @IsOptional()
  @IsString()
  @Length(0, 40)
  classe?: string | null;

  @ApiPropertyOptional({ type: Number, nullable: true, minimum: 1 })
  @IsOptional()
  @IsInt({ message: "La posizione deve essere un numero intero." })
  @Min(1)
  @Max(1000)
  posizione?: number | null;

  @ApiPropertyOptional({ type: Number, nullable: true, minimum: 1 })
  @IsOptional()
  @IsInt({ message: "Il numero di alunni deve essere intero." })
  @Min(1)
  @Max(1000)
  alunni?: number | null;

  @ApiPropertyOptional({ type: String, nullable: true, maxLength: 500, description: "Il commento della scuola, mai informazioni sulla salute." })
  @IsOptional()
  @IsString()
  @Length(0, 500)
  commento?: string | null;

  @ApiProperty({ type: [VotoPagellaDto], maxItems: 20 })
  @IsArray()
  @ArrayMaxSize(20)
  @ValidateNested({ each: true })
  @Type(() => VotoPagellaDto)
  voti!: VotoPagellaDto[];
}

export class TotalePagella {
  @ApiProperty()
  punti!: number;

  @ApiProperty()
  massimo!: number;
}

export class PagellaRisposta {
  @ApiProperty()
  anno!: number;

  @ApiProperty()
  trimestre!: number;

  @ApiProperty({ type: String, nullable: true })
  classe!: string | null;

  @ApiProperty({ type: Number, nullable: true })
  posizione!: number | null;

  @ApiProperty({ type: Number, nullable: true })
  alunni!: number | null;

  @ApiProperty({ type: String, nullable: true })
  commento!: string | null;

  @ApiProperty({ type: [VotoPagellaDto] })
  voti!: VotoPagellaDto[];

  @ApiProperty({ type: TotalePagella, nullable: true, description: "La somma dei voti; vuoto se non ce ne sono." })
  totale!: TotalePagella | null;
}

export class CaricaFotoDto extends DataContenutoDto {
  @ApiProperty({ enum: ["pubblica", "riservata"], description: "Pubblica per social e vetrina, riservata al padrino (FR-FOTO-01)." })
  @IsIn(["pubblica", "riservata"], { message: "La visibilità deve essere pubblica o riservata." })
  visibilita!: "pubblica" | "riservata";
}

export class ContenutoRisposta {
  @ApiProperty({ format: "uuid" })
  id!: string;

  @ApiProperty({ enum: ["foto", "notizia", "pagella"] })
  tipo!: string;

  @ApiProperty({ enum: ["pubblica", "riservata"] })
  visibilita!: string;

  @ApiProperty()
  nascosto!: boolean;

  @ApiProperty({ description: "Il consenso della famiglia copre questo contenuto: se è falso l'immagine non si apre (FR-CON-01)." })
  conConsenso!: boolean;

  @ApiProperty({ description: "È la prova di un aiuto: senza, l'aiuto torna da rendicontare." })
  prova!: boolean;

  @ApiProperty({ type: String, nullable: true, description: "Il testo della notizia, o quello scritto dalla referente per la foto (VOL-02 AC-06)." })
  testo!: string | null;

  @ApiProperty()
  ordine!: number;

  @ApiProperty({ format: "date", description: "A quando si riferisce: gli elenchi seguono questa data (FR-FOTO-02)." })
  data!: string;

  @ApiProperty({ type: PagellaRisposta, nullable: true, description: "I dati della pagella, se qualcuno li ha scritti." })
  pagella!: PagellaRisposta | null;

  @ApiProperty({ format: "date-time" })
  creatoIl!: string;
}

export class ElencoContenutiRisposta {
  @ApiProperty({ type: [ContenutoRisposta] })
  items!: ContenutoRisposta[];

  @ApiProperty()
  page!: number;

  @ApiProperty()
  pageSize!: number;

  @ApiProperty()
  totalItems!: number;
}

export class ModificaContenutoDto extends DataContenutoDto {
  @ApiPropertyOptional({ description: "true nasconde il contenuto a tutti tranne che all'amministratore, false lo mostra di nuovo." })
  @ValidateIf((_, valore) => valore !== undefined)
  @IsBoolean({ message: "Indica se nascondere o mostrare." })
  nascosto?: boolean;

  @ApiPropertyOptional({ type: PagellaDto, nullable: true, description: "I dati della pagella; null li toglie." })
  @IsOptional()
  @ValidateNested()
  @Type(() => PagellaDto)
  pagella?: PagellaDto | null;
}

export class ScriviNotiziaDto extends DataContenutoDto {
  @ApiProperty({ maxLength: 2000, description: "Il testo della referente. Le informazioni sanitarie vanno nel campo riservato, non qui." })
  @IsString()
  @Length(1, 2000, { message: "La notizia deve avere da 1 a 2000 caratteri." })
  testo!: string;
}

// L'elenco può essere di foto (predefinito) o di notizie. Il campo sort non è supportato.
export class ElencoContenutiDto extends ParametriPaginazione {
  @ApiPropertyOptional({ enum: ["foto", "notizia", "pagella"], default: "foto" })
  @IsOptional()
  @IsIn(["foto", "notizia", "pagella"], { message: "Il tipo deve essere foto, notizia o pagella." })
  tipo: "foto" | "notizia" | "pagella" = "foto";

  @ApiPropertyOptional({ default: false, description: "Solo per l'amministratore: elenca anche i contenuti senza consenso, per poterli eliminare." })
  @IsOptional()
  @Transform(({ value }) => (value === "true" ? true : value === "false" ? false : value))
  @IsBoolean({ message: "Il valore di gestione deve essere true o false." })
  gestione: boolean = false;
}
