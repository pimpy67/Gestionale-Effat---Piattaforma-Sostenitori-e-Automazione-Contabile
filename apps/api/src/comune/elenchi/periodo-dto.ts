import { ApiPropertyOptional } from "@nestjs/swagger";
import { IsOptional, ValidateBy } from "class-validator";
import { ParametriPaginazione } from "../paginazione/paginazione";
import { eGiorno } from "./periodo";

export const Giorno = () => ValidateBy({ name: "giorno", validator: { validate: (v) => typeof v === "string" && eGiorno(v), defaultMessage: () => "La data deve essere un giorno, per esempio 2026-12-31." } });

// Gli elenchi che si filtrano per periodo (FR-REP-01): senza date si vede tutto.
export class ElencoPeriodoDto extends ParametriPaginazione {
  @ApiPropertyOptional({ example: "2026-01-01" }) @IsOptional() @Giorno() dal?: string;
  @ApiPropertyOptional({ example: "2026-12-31", description: "Compreso" }) @IsOptional() @Giorno() al?: string;
}
