import { ApiProperty } from "@nestjs/swagger";
import { IsBoolean, IsDateString, IsIn, IsNotEmpty, IsOptional, IsString, Matches, MaxLength } from "class-validator";
import { SCOPI, type Scopo } from "../dominio/consensi";

const OBBLIGATORIO = (campo: string) => ({ message: `${campo} è obbligatorio.` });

export class CreaFamigliaDto {
  @ApiProperty({ example: "Mariam Akello" })
  @IsString(OBBLIGATORIO("Il genitore o tutore"))
  @Matches(/\S/, OBBLIGATORIO("Il genitore o tutore"))
  @MaxLength(150)
  genitoreTutore: string;

  @ApiProperty({ example: "Lira" })
  @IsString(OBBLIGATORIO("Il villaggio"))
  @Matches(/\S/, OBBLIGATORIO("Il villaggio"))
  @MaxLength(100)
  villaggio: string;

  @ApiProperty({ example: "Lira" })
  @IsString(OBBLIGATORIO("Il distretto"))
  @Matches(/\S/, OBBLIGATORIO("Il distretto"))
  @MaxLength(100)
  distretto: string;
}

export class CreaBambinoDto {
  @IsString(OBBLIGATORIO("Il nome"))
  @Matches(/\S/, OBBLIGATORIO("Il nome"))
  @MaxLength(100)
  nome: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  cognome?: string;

  @ApiProperty({ example: "2016-03-14" })
  @IsDateString({}, { message: "La data di nascita non è valida (AAAA-MM-GG)." })
  dataNascita: string;

  @IsString(OBBLIGATORIO("Il villaggio"))
  @Matches(/\S/, OBBLIGATORIO("Il villaggio"))
  @MaxLength(100)
  villaggio: string;

  @IsOptional()
  @IsString()
  @MaxLength(150)
  scuola?: string;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  classe?: string;

  @IsOptional()
  @IsString()
  @MaxLength(5000)
  storia?: string;
}

class CaselleDto {
  @IsBoolean({ message: "Ogni casella è sì o no." }) padrino: boolean;
  @IsBoolean({ message: "Ogni casella è sì o no." }) pubblicazione: boolean;
  @IsBoolean({ message: "Ogni casella è sì o no." }) compleanno: boolean;
  @IsBoolean({ message: "Ogni casella è sì o no." }) salute: boolean;
}

export class RegistraModuloDto {
  @ApiProperty({ example: "2026-12-20" })
  @IsDateString({}, { message: "La data di firma non è valida (AAAA-MM-GG)." })
  firmatoIl: string;

  @IsString(OBBLIGATORIO("Chi ha raccolto il modulo"))
  @Matches(/\S/, OBBLIGATORIO("Chi ha raccolto il modulo"))
  @MaxLength(150)
  raccoltoDa: string;

  // Riferimento al file della scansione; l'upload del file arriverà in un passo successivo.
  @IsString(OBBLIGATORIO("Il riferimento alla scansione"))
  @IsNotEmpty(OBBLIGATORIO("Il riferimento alla scansione"))
  @MaxLength(500)
  percorsoFile: string;

  scopi: CaselleDto;
}

export class RevocaDto {
  @IsIn(SCOPI, { message: "Scopo non valido." })
  scopo: Scopo;
}
