import { ApiProperty, PartialType } from "@nestjs/swagger";
import { Equals, IsDateString, IsOptional, IsString, IsUrl, Matches, MaxLength } from "class-validator";

const DATA = { message: "La data non è valida (AAAA-MM-GG)." };

export class CreaNotiziaDto {
  @ApiProperty({ example: "Campagna di Natale" })
  @IsString({ message: "Il titolo è obbligatorio." })
  @Matches(/\S/, { message: "Il titolo è obbligatorio." })
  @MaxLength(150, { message: "Il titolo può avere al massimo 150 caratteri." })
  titolo!: string;

  @ApiProperty({ example: "Fino all'Epifania raccogliamo materassi per 20 famiglie." })
  @IsString({ message: "Il testo è obbligatorio." })
  @Matches(/\S/, { message: "Il testo è obbligatorio." })
  @MaxLength(2000, { message: "Il testo può avere al massimo 2000 caratteri." })
  testo!: string;

  // Solo https: il collegamento lo aprono i sostenitori.
  @ApiProperty({ type: String, required: false, nullable: true, example: "https://effataitalia.it/newsletter", description: "Newsletter o pagina del sito; null per toglierlo" })
  @IsOptional()
  @IsUrl({ protocols: ["https"], require_protocol: true }, { message: "Scrivi un indirizzo completo, che inizia con https://" })
  @MaxLength(500, { message: "L'indirizzo è troppo lungo." })
  link?: string | null;

  @ApiProperty({ type: String, required: false, nullable: true, example: "2027-01-06", description: "L'ultimo giorno in cui si vede; null = senza fine" })
  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, DATA)
  @IsDateString({ strict: true }, DATA)
  fineIl?: string | null;
}

export class AggiornaNotiziaDto extends PartialType(CreaNotiziaDto, { skipNullProperties: false }) {}

// Come per i contenuti social senza un beneficiario preciso (FR-CON-01): chi carica conferma.
export class CaricaFotoNotiziaDto {
  @ApiProperty({ enum: ["true"], description: "Conferma che nella foto non ci sono minori riconoscibili senza consenso" })
  @Equals("true", { message: "Conferma che nella foto non ci sono minori riconoscibili senza il consenso della famiglia." })
  senzaMinori!: "true";
}

export class NotiziaRisposta {
  @ApiProperty({ type: String }) id!: string;
  @ApiProperty({ type: String }) titolo!: string;
  @ApiProperty({ type: String }) testo!: string;
  @ApiProperty({ type: String, nullable: true }) link!: string | null;
  @ApiProperty({ type: String, format: "date-time" }) pubblicataIl!: string;
  @ApiProperty({ type: String, nullable: true, example: "2027-01-06" }) fineIl!: string | null;
  @ApiProperty({ type: String, nullable: true, description: "L'immagine si apre con /media/{id}; null = senza foto" }) fotoId!: string | null;
}
