import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { IsIn, IsOptional, IsString, IsUUID, Length, MaxLength } from "class-validator";
import { ParametriPaginazione } from "../../../comune/paginazione/paginazione";
import type { Cosa } from "../dati/repository-cose-da-fare";
import { TIPI_COSA, type TipoCosa } from "../dominio/cose-da-fare";

export class ConsegnaDto {
  @ApiProperty({ format: "uuid", description: "La voce fissa consegnata" })
  @IsUUID()
  categoriaId!: string;

  @ApiProperty({ example: "FAM-0045", description: "Chi ha ricevuto la consegna: obbligatoria" })
  @IsString()
  @Length(1, 20, { message: "Scegli la famiglia che ha ricevuto la consegna." })
  codiceFamiglia!: string;
}
export class CercaFamiglieDto {
  @ApiProperty({ maxLength: 100, description: "Codice, villaggio o nome di un bambino" })
  @IsString()
  @Length(1, 100)
  testo!: string;
}
export class VoceInAttesaRisposta {
  @ApiProperty() categoriaId!: string;
  @ApiProperty() nome!: string;
  @ApiProperty() donazioni!: number;
  @ApiProperty() dal!: string;
}
export class FamigliaConsegnaRisposta {
  @ApiProperty() codice!: string;
  @ApiProperty() villaggio!: string;
  @ApiProperty({ type: [String] }) bambini!: string[];
  @ApiProperty({ description: "false: chi ha donato vedrà solo la data della consegna, senza foto" }) consensoFoto!: boolean;
}

export class CoseDaFareDto extends ParametriPaginazione {
  @ApiPropertyOptional({ enum: TIPI_COSA })
  @IsOptional()
  @IsIn(TIPI_COSA, { message: "Il tipo deve essere prove, scheda o bozza." })
  tipo?: TipoCosa;

  @ApiPropertyOptional({ maxLength: 100 })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  villaggio?: string;
}
export class PresaInCaricoDto {
  @ApiPropertyOptional({ format: "uuid", description: "Solo per l'amministratore: il volontario a cui assegnare la voce" })
  @IsOptional()
  @IsUUID()
  utenteId?: string;
}
export class CosaDaFareRisposta {
  @ApiProperty({ enum: TIPI_COSA, description: "prove: mancano le prove di un aiuto; scheda: bambino senza aggiornamenti; bozza: richiesta da completare" }) tipo!: TipoCosa;
  @ApiProperty({ description: "L'intervento, il codice del bambino o la richiesta, secondo il tipo" }) id!: string;
  @ApiProperty() titolo!: string;
  @ApiProperty({ type: String, nullable: true }) beneficiario!: string | null;
  @ApiProperty({ type: String, nullable: true }) villaggio!: string | null;
  @ApiProperty({ type: String, nullable: true, description: "Le prove che mancano, o che cosa correggere nella bozza" }) dettaglio!: string | null;
  @ApiProperty() dal!: string;
  @ApiProperty({ type: String, nullable: true, description: "Chi l'ha presa in carico (AC-03)" }) incaricato!: string | null;
  @ApiProperty({ description: "L'ho presa in carico io" }) mia!: boolean;
}
export class PaginaCoseDaFareRisposta {
  @ApiProperty({ type: [CosaDaFareRisposta] }) items!: CosaDaFareRisposta[];
  @ApiProperty() page!: number;
  @ApiProperty() pageSize!: number;
  @ApiProperty() totalItems!: number;
}
export class VolontarioRisposta {
  @ApiProperty() id!: string;
  @ApiProperty() nome!: string;
}

export const cosaRisposta = (c: Cosa, chiId: string): CosaDaFareRisposta => ({
  tipo: c.tipo,
  id: c.id,
  titolo: c.titolo,
  beneficiario: c.beneficiario,
  villaggio: c.villaggio,
  dettaglio: c.dettaglio,
  dal: c.dal.toISOString(),
  incaricato: c.incaricato || null,
  mia: c.incaricato_id === chiId,
});
