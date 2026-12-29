import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { IsOptional, IsUUID, ValidateBy } from "class-validator";
import { ParametriPaginazione } from "../../../comune/paginazione/paginazione";
import { GRUPPI, SCADENZE, VOCI } from "../dati/repository-vista";
import { eGiorno } from "../dominio/periodo";

const Giorno = () => ValidateBy({ name: "giorno", validator: { validate: (v) => typeof v === "string" && eGiorno(v), defaultMessage: () => "La data deve essere un giorno, per esempio 2026-12-31." } });

export class PeriodoDto {
  @ApiPropertyOptional({ example: "2026-01-01", description: "Se manca, il 1° gennaio dell'anno di «al»" })
  @IsOptional()
  @Giorno()
  dal?: string;

  @ApiPropertyOptional({ example: "2026-12-31", description: "Compreso; se manca, oggi" })
  @IsOptional()
  @Giorno()
  al?: string;
}

export class ElencoVoceDto extends ParametriPaginazione {
  @ApiPropertyOptional({ example: "2026-01-01" }) @IsOptional() @Giorno() dal?: string;
  @ApiPropertyOptional({ example: "2026-12-31" }) @IsOptional() @Giorno() al?: string;
  @ApiPropertyOptional({ description: "Solo per gli aiuti: un tipo solo" }) @IsOptional() @IsUUID(undefined, { message: "La categoria non è valida." }) categoriaId?: string;
}

export class NumeroRisposta {
  @ApiProperty({ enum: VOCI }) voce!: string;
  @ApiProperty({ enum: GRUPPI }) gruppo!: string;
  @ApiProperty() numero!: number;
  @ApiProperty({ type: Number, nullable: true, description: "La somma degli importi; mai per il volontario" }) totaleCentesimi!: number | null;
  @ApiProperty({ type: Number, nullable: true, description: "Il numero è una parte di questo" }) su!: number | null;
}
export class StatoTipoRisposta {
  @ApiProperty() stato!: string;
  @ApiProperty() numero!: number;
}
export class InterventiTipoRisposta {
  @ApiProperty() categoriaId!: string;
  @ApiProperty() nome!: string;
  @ApiProperty({ type: [StatoTipoRisposta] }) stati!: StatoTipoRisposta[];
}
export class VistaInsiemeRisposta {
  @ApiProperty() dal!: string;
  @ApiProperty() al!: string;
  @ApiProperty({ type: [NumeroRisposta] }) numeri!: NumeroRisposta[];
  @ApiProperty({ type: [InterventiTipoRisposta] }) interventiPerTipo!: InterventiTipoRisposta[];
}
export class EstrattoAttesoRisposta {
  @ApiProperty({ example: "2026-11" }) mese!: string;
  @ApiProperty({ example: "2026-12-10" }) entro!: string;
  @ApiProperty() importato!: boolean;
  @ApiProperty() inRitardo!: boolean;
}
export class ScadenzaRisposta {
  @ApiProperty({ enum: SCADENZE }) voce!: string;
  @ApiProperty() numero!: number;
  @ApiProperty({ type: String, nullable: true, description: "La data della prima" }) prima!: string | null;
}
export class ScadenzeRisposta {
  @ApiProperty({ type: EstrattoAttesoRisposta }) estratto!: EstrattoAttesoRisposta;
  @ApiProperty({ type: [ScadenzaRisposta] }) scadenze!: ScadenzaRisposta[];
}
export class RigaVoceRisposta {
  @ApiProperty({ type: String, nullable: true, enum: ["persona", "bambino", "famiglia", "intervento", "richiesta"], description: "La scheda da aprire" }) tipo!: string | null;
  @ApiProperty({ type: String, nullable: true }) id!: string | null;
  @ApiProperty() titolo!: string;
  @ApiProperty({ type: String, nullable: true }) dettaglio!: string | null;
  @ApiProperty({ type: String, nullable: true }) data!: string | null;
  @ApiProperty({ type: Number, nullable: true }) importoCentesimi!: number | null;
}
export class PaginaVoceRisposta {
  @ApiProperty({ type: [RigaVoceRisposta] }) items!: RigaVoceRisposta[];
  @ApiProperty() page!: number;
  @ApiProperty() pageSize!: number;
  @ApiProperty() totalItems!: number;
}
