import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { Type } from "class-transformer";
import { IsIn, IsInt, IsOptional, IsString, IsUUID, Length } from "class-validator";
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
}
