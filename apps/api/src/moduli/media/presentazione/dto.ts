import { ApiProperty } from "@nestjs/swagger";
import { Type } from "class-transformer";
import { IsInt, IsString, IsUUID, Length } from "class-validator";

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
