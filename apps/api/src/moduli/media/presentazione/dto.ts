import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { Transform, Type } from "class-transformer";
import { IsBoolean, IsIn, IsInt, IsOptional, IsString, IsUUID, Length } from "class-validator";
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

export class CaricaFotoDto {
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

export class NascondiContenutoDto {
  @ApiProperty({ description: "true nasconde il contenuto a tutti tranne che all'amministratore, false lo mostra di nuovo." })
  @IsBoolean({ message: "Indica se nascondere o mostrare." })
  nascosto!: boolean;
}

export class ScriviNotiziaDto {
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
