import { Transform } from "class-transformer";
import { ApiPropertyOptional, ApiProperty } from "@nestjs/swagger";
import { IsBoolean, IsIn, IsInt, IsOptional, IsString, IsUUID, Length, Min } from "class-validator";
import { TIPI_CATEGORIA, TipoCategoria } from "../dominio/categorie";

export class CreaCategoriaDto {
  @ApiProperty({ example: "Materassi" })
  @IsString()
  @Length(1, 120)
  nome!: string;

  @ApiProperty({ enum: TIPI_CATEGORIA })
  @IsIn(TIPI_CATEGORIA as unknown as string[])
  tipo!: TipoCategoria;

  @ApiPropertyOptional({ type: String, nullable: true, example: "Animali" })
  @IsOptional()
  @IsString()
  @Length(1, 120)
  gruppo?: string | null;

  @ApiPropertyOptional({ type: Number, nullable: true, description: "Costo di listino in centesimi; vuoto vuol dire importo libero." })
  @IsOptional()
  @IsInt()
  @Min(1, { message: "Il costo di listino è maggiore di zero, oppure vuoto per un importo libero." })
  costoListinoCentesimi?: number | null;

  @ApiProperty({ description: "Capitolo di imputazione (id)." })
  @IsUUID()
  capitoloId!: string;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  inVetrina?: boolean;

  @ApiPropertyOptional({ description: "Il pagamento apre un'adozione annuale (FR-ADO-04); solo per le richieste personali." })
  @IsOptional()
  @IsBoolean()
  adozione?: boolean;
}

export class AggiornaCategoriaDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @Length(1, 120)
  nome?: string;

  @ApiPropertyOptional({ enum: TIPI_CATEGORIA })
  @IsOptional()
  @IsIn(TIPI_CATEGORIA as unknown as string[])
  tipo?: TipoCategoria;

  @ApiPropertyOptional({ type: String, nullable: true })
  @IsOptional()
  @IsString()
  @Length(1, 120)
  gruppo?: string | null;

  @ApiPropertyOptional({ type: Number, nullable: true })
  @IsOptional()
  @IsInt()
  @Min(1, { message: "Il costo di listino è maggiore di zero, oppure vuoto per un importo libero." })
  costoListinoCentesimi?: number | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  capitoloId?: string;

  @ApiPropertyOptional({ description: "false nasconde la categoria dalla vetrina e dal bot." })
  @IsOptional()
  @IsBoolean()
  inVetrina?: boolean;

  @ApiPropertyOptional({ description: "Il pagamento apre un'adozione annuale (FR-ADO-04); solo per le richieste personali." })
  @IsOptional()
  @IsBoolean()
  adozione?: boolean;
}

export class VoceChecklistDto {
  @ApiProperty({ example: "Foto della consegna" })
  @IsString()
  @Length(1, 200)
  nome!: string;

  @ApiPropertyOptional({ default: 0 })
  @IsOptional()
  @IsInt()
  @Min(0)
  ordine?: number;
}

export class AggiornaVoceChecklistDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @Length(1, 200)
  nome?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Min(0)
  ordine?: number;
}

export class ElencoCategorieDto {
  @ApiPropertyOptional({ description: "Solo per chi gestisce le categorie: mostra anche le categorie nascoste." })
  @IsOptional()
  @Transform(({ value }) => value === true || value === "true")
  @IsBoolean()
  nascoste?: boolean;
}

export class CapitoloRisposta {
  @ApiProperty() id!: string;
  @ApiProperty() nome!: string;
}

export class VoceChecklistRisposta {
  @ApiProperty() id!: string;
  @ApiProperty() nome!: string;
  @ApiProperty() ordine!: number;
}

export class CategoriaRisposta {
  @ApiProperty() id!: string;
  @ApiProperty() nome!: string;
  @ApiProperty({ enum: TIPI_CATEGORIA }) tipo!: string;
  @ApiProperty({ type: String, nullable: true }) gruppo!: string | null;
  @ApiProperty({ type: Number, nullable: true }) costoListinoCentesimi!: number | null;
  @ApiProperty() capitoloId!: string;
  @ApiProperty() inVetrina!: boolean;
  @ApiProperty() adozione!: boolean;
  @ApiProperty({ type: [VoceChecklistRisposta] }) vociChecklist!: VoceChecklistRisposta[];
}
