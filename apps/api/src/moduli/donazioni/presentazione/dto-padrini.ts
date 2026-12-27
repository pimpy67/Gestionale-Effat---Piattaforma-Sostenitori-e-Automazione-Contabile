import { ApiProperty, ApiPropertyOptional, PartialType, PickType } from "@nestjs/swagger";
import { Transform } from "class-transformer";
import { IsBoolean, IsEmail, IsInt, IsOptional, IsString, IsUUID, Length, Matches, Max, MaxLength, Min } from "class-validator";
import { ParametriPaginazione } from "../../../comune/paginazione/paginazione";
import { normalizzaEmail } from "../../accessi/applicazione/segreti";
import { anniCompiuti } from "../../famiglie/dominio/eta";
import { oggiInItalia } from "../../famiglie/dominio/uscita";
import type { Padrino, RepositoryPadrini } from "../dati/repository-padrini";

const pulito = ({ value }: { value: unknown }) => (typeof value === "string" ? value.trim() || null : value);

export class PadrinoDto {
  @ApiProperty() @Transform(pulito) @IsString({ message: "Scrivi il nome." }) @Length(1, 100, { message: "Al massimo 100 caratteri." }) nome!: string;
  @ApiProperty() @Transform(pulito) @IsString({ message: "Scrivi il cognome." }) @Length(1, 100, { message: "Al massimo 100 caratteri." }) cognome!: string;

  @ApiPropertyOptional({ type: String, nullable: true, description: "Se c'è, il padrino ritrova il suo bambino quando si registra" })
  @Transform(({ value }) => (typeof value === "string" ? normalizzaEmail(value) || null : value))
  @IsOptional()
  @IsEmail({}, { message: "Scrivi un indirizzo email valido." })
  @MaxLength(254, { message: "Scrivi un indirizzo email valido." })
  email?: string | null;

  @ApiPropertyOptional({ type: String, nullable: true }) @Transform(pulito) @IsOptional() @IsString() @MaxLength(30, { message: "Al massimo 30 caratteri." }) telefono?: string | null;

  @ApiPropertyOptional({ type: String, nullable: true, description: "Quello che si sa del bambino: è un indizio, non un abbinamento (AMM-09 AC-02)" })
  @Transform(pulito)
  @IsOptional()
  @IsString()
  @MaxLength(500, { message: "Al massimo 500 caratteri." })
  indizi?: string | null;

  @ApiPropertyOptional({ description: "true per aggiungerlo anche se c'è già una persona con lo stesso nome" }) @IsOptional() @IsBoolean() confermaDoppione?: boolean;
}
export class ModificaPadrinoDto extends PartialType(PickType(PadrinoDto, ["nome", "cognome", "email", "telefono", "indizi"] as const)) {}

export class CercaBambiniLiberiDto extends ParametriPaginazione {
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(100, { message: "Scrivi al massimo 100 caratteri." }) testo?: string;
}
export class CercaPadriniDto extends CercaBambiniLiberiDto {
  @ApiPropertyOptional({ description: "true: anche i padrini già collegati a un bambino" })
  @IsOptional()
  @Transform(({ value }) => value === true || value === "true")
  @IsBoolean()
  tutti?: boolean;
}

export class AbbinamentoDto {
  @ApiProperty() @IsUUID() sostenitoreId!: string;
  @ApiProperty({ example: "BAM-0215" }) @Matches(/^BAM-\d{4,10}$/, { message: "Scegli il bambino." }) codiceBambino!: string;
  @ApiProperty({ example: 2021 }) @IsInt({ message: "Scrivi l'anno." }) @Min(2000, { message: "Scrivi l'anno." }) @Max(2100, { message: "Scrivi l'anno." }) dal!: number;
  @ApiProperty({ example: 2026 }) @IsInt({ message: "Scrivi l'anno." }) @Min(2000, { message: "Scrivi l'anno." }) @Max(2100, { message: "Scrivi l'anno." }) ultimoAnnoPagato!: number;
  @ApiProperty({ example: 18000 }) @IsInt({ message: "Scrivi l'importo." }) @Min(1, { message: "Scrivi l'importo." }) @Max(100_000_000, { message: "L'importo è troppo alto." }) importoCentesimi!: number;
  @ApiProperty({ description: "La referente ha confermato che il bambino è il suo (AMM-09 AC-04)" }) @IsBoolean() confermatoDallaReferente!: boolean;
}

export class BambinoAbbinatoRisposta {
  @ApiProperty({ type: String, nullable: true }) codice!: string | null;
  @ApiProperty() nome!: string;
}
export class PadrinoRisposta {
  @ApiProperty() id!: string;
  @ApiProperty() nome!: string;
  @ApiProperty() cognome!: string;
  @ApiProperty({ type: String, nullable: true }) email!: string | null;
  @ApiProperty({ type: String, nullable: true }) telefono!: string | null;
  @ApiProperty({ type: String, nullable: true }) indizi!: string | null;
  @ApiProperty({ description: "Ha un account: i suoi dati li cambia lui" }) registrato!: boolean;
  @ApiProperty({ type: [BambinoAbbinatoRisposta] }) bambini!: BambinoAbbinatoRisposta[];
}
export class PaginaPadriniRisposta {
  @ApiProperty({ type: [PadrinoRisposta] }) items!: PadrinoRisposta[];
  @ApiProperty() page!: number;
  @ApiProperty() pageSize!: number;
  @ApiProperty() totalItems!: number;
}
export class BambinoLiberoRisposta {
  @ApiProperty() codice!: string;
  @ApiProperty() nome!: string;
  @ApiProperty({ type: String, nullable: true }) cognome!: string | null;
  @ApiProperty() eta!: number;
  @ApiProperty() villaggio!: string;
  @ApiProperty({ description: "Ha una richiesta di adozione aperta: con l'abbinamento si chiude" }) inVetrina!: boolean;
}
export class PaginaBambiniLiberiRisposta {
  @ApiProperty({ type: [BambinoLiberoRisposta] }) items!: BambinoLiberoRisposta[];
  @ApiProperty() page!: number;
  @ApiProperty() pageSize!: number;
  @ApiProperty() totalItems!: number;
}

export function padrinoRisposta(p: Padrino): PadrinoRisposta {
  return { id: p.id, nome: p.nome ?? "", cognome: p.cognome ?? "", email: p.email, telefono: p.telefono, indizi: p.indizi_recupero, registrato: p.utente_id !== null, bambini: p.adozioni.map((a) => a.bambino) };
}
type BambinoLibero = Awaited<ReturnType<RepositoryPadrini["bambiniSenzaPadrino"]>>["righe"][number];
export function bambinoLibero(b: BambinoLibero, adesso: Date): BambinoLiberoRisposta {
  return { codice: b.codice!, nome: b.nome, cognome: b.cognome, eta: anniCompiuti(b.data_nascita.toISOString().slice(0, 10), oggiInItalia(adesso)), villaggio: b.villaggio, inVetrina: b.richieste.length > 0 };
}
