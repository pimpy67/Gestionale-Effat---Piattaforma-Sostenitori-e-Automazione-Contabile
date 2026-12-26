import { Transform } from "class-transformer";
import { ApiProperty, PartialType, PickType } from "@nestjs/swagger";
import { IsBoolean, IsDateString, IsIn, IsOptional, IsString, Matches, MaxLength } from "class-validator";
import { SCOPI, type Scopo } from "../dominio/consensi";

const OBBLIGATORIO = (campo: string) => ({ message: `${campo} è obbligatorio.` });

// Ogni campo ha @ApiProperty: il client del web si genera dalla specifica e ne prende i nomi da lì.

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
  @ApiProperty({ example: "Akello" })
  @IsString(OBBLIGATORIO("Il nome"))
  @Matches(/\S/, OBBLIGATORIO("Il nome"))
  @MaxLength(100)
  nome: string;

  @ApiProperty({ example: "Grace", required: false })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  cognome?: string;

  @ApiProperty({ example: "2016-03-14" })
  @IsDateString({}, { message: "La data di nascita non è valida (AAAA-MM-GG)." })
  dataNascita: string;

  @ApiProperty({ example: "Lira" })
  @IsString(OBBLIGATORIO("Il villaggio"))
  @Matches(/\S/, OBBLIGATORIO("Il villaggio"))
  @MaxLength(100)
  villaggio: string;

  @ApiProperty({ example: "Scuola primaria", required: false })
  @IsOptional()
  @IsString()
  @MaxLength(150)
  scuola?: string;

  @ApiProperty({ example: "P4", required: false })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  classe?: string;

  @ApiProperty({ required: false, description: "Mai informazioni sulla salute: hanno il loro campo riservato" })
  @IsOptional()
  @IsString()
  @MaxLength(5000)
  storia?: string;

  @ApiProperty({ type: Boolean, required: false, description: "Vero per aggiungere il bambino anche se è un possibile doppione (AMM-02 AC-03)" })
  @IsOptional()
  @IsBoolean({ message: "La conferma è sì o no." })
  confermaDoppione?: boolean;
}

// Nelle modifiche ogni campo si può omettere (resta com'è). I dati obbligatori non si possono svuotare:
// skipNullProperties a false rifiuta null. Codici FAM e BAM non sono qui: non si cambiano mai (FR-COD-01).
export class AggiornaFamigliaDto extends PartialType(CreaFamigliaDto, { skipNullProperties: false }) {}

// I dati facoltativi si svuotano con null.
export class AggiornaBambinoDto extends PartialType(PickType(CreaBambinoDto, ["nome", "dataNascita", "villaggio"] as const), { skipNullProperties: false }) {
  @ApiProperty({ type: String, required: false, nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  cognome?: string | null;

  @ApiProperty({ type: String, required: false, nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(150)
  scuola?: string | null;

  @ApiProperty({ type: String, required: false, nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  classe?: string | null;

  @ApiProperty({ type: String, required: false, nullable: true, description: "Mai informazioni sulla salute: hanno il loro campo riservato" })
  @IsOptional()
  @IsString()
  @MaxLength(5000)
  storia?: string | null;
}

export class ScriviNotaSanitariaDto {
  @ApiProperty({ description: "Solo le informazioni indispensabili per organizzare l'aiuto" })
  @IsString(OBBLIGATORIO("Il testo"))
  @Matches(/\S/, OBBLIGATORIO("Il testo"))
  @MaxLength(2000)
  testo: string;
}

export class UscitaBambinoDto {
  @ApiProperty({ example: "2026-12-20", description: "Il giorno dell'uscita: non nel futuro" })
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: "La data non è valida (AAAA-MM-GG)." })
  @IsDateString({ strict: true }, { message: "La data non è valida (AAAA-MM-GG)." })
  data: string;

  @ApiProperty({ example: "La famiglia si è trasferita" })
  @IsString(OBBLIGATORIO("Il motivo"))
  @Matches(/\S/, OBBLIGATORIO("Il motivo"))
  @MaxLength(500)
  motivo: string;
}

// Il modulo arriva come multipart: le caselle sono testo ("true" o "false"). Una casella non inviata vale no (FR-CON-01).
const CASELLA = () => Transform(({ value }) => value === true || value === "true");
const MESSAGGIO_CASELLA = { message: "Ogni casella è sì o no." };

export class RegistraModuloDto {
  @ApiProperty({ example: "2026-12-20" })
  @IsDateString({}, { message: "La data di firma non è valida (AAAA-MM-GG)." })
  firmatoIl: string;

  @ApiProperty({ example: "Silvia" })
  @IsString(OBBLIGATORIO("Chi ha raccolto il modulo"))
  @Matches(/\S/, OBBLIGATORIO("Chi ha raccolto il modulo"))
  @MaxLength(150)
  raccoltoDa: string;

  @ApiProperty({ type: Boolean, required: false })
  @CASELLA()
  @IsBoolean(MESSAGGIO_CASELLA)
  padrino: boolean;

  @ApiProperty({ type: Boolean, required: false })
  @CASELLA()
  @IsBoolean(MESSAGGIO_CASELLA)
  pubblicazione: boolean;

  @ApiProperty({ type: Boolean, required: false })
  @CASELLA()
  @IsBoolean(MESSAGGIO_CASELLA)
  compleanno: boolean;

  @ApiProperty({ type: Boolean, required: false })
  @CASELLA()
  @IsBoolean(MESSAGGIO_CASELLA)
  salute: boolean;
}

export class RevocaDto {
  @ApiProperty({ enum: SCOPI, description: "Lo scopo che la famiglia revoca: effetto immediato" })
  @IsIn(SCOPI, { message: "Scopo non valido." })
  scopo: Scopo;
}
