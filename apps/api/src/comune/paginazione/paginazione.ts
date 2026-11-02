import { ApiPropertyOptional } from "@nestjs/swagger";
import { Type } from "class-transformer";
import { IsInt, IsOptional, IsString, Max, Min } from "class-validator";

// Paginazione uniforme (cap. 11.3): page da 1, pageSize 20 se non indicato e al massimo 100,
// sort per l'ordinamento ("campo" crescente, "-campo" decrescente); la risposta riporta totalItems.
export const DIMENSIONE_PREDEFINITA = 20;
export const DIMENSIONE_MASSIMA = 100;

export class ParametriPaginazione {
  @ApiPropertyOptional({ minimum: 1, default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: "La pagina deve essere un numero intero." })
  @Min(1, { message: "La pagina parte da 1." })
  page: number = 1;

  @ApiPropertyOptional({ minimum: 1, maximum: DIMENSIONE_MASSIMA, default: DIMENSIONE_PREDEFINITA })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: "La dimensione della pagina deve essere un numero intero." })
  @Min(1, { message: "La dimensione della pagina è almeno 1." })
  @Max(DIMENSIONE_MASSIMA, { message: `La dimensione della pagina è al massimo ${DIMENSIONE_MASSIMA}.` })
  pageSize: number = DIMENSIONE_PREDEFINITA;

  @ApiPropertyOptional({ description: 'Campo di ordinamento; con "-" davanti è decrescente' })
  @IsOptional()
  @IsString()
  sort?: string;
}

export interface Pagina<T> {
  items: T[];
  page: number;
  pageSize: number;
  totalItems: number;
}

export interface Ordinamento<C extends string> {
  campo: C;
  direzione: "asc" | "desc";
}

// Traduce "sort" in un ordinamento fra i campi ammessi; un campo non ammesso è un errore del client.
export function leggiOrdinamento<C extends string>(
  sort: string | undefined,
  ammessi: readonly C[],
  predefinito: Ordinamento<C>,
): Ordinamento<C> | null {
  if (!sort) return predefinito;
  const decrescente = sort.startsWith("-");
  const campo = (decrescente ? sort.slice(1) : sort) as C;
  if (!ammessi.includes(campo)) return null;
  return { campo, direzione: decrescente ? "desc" : "asc" };
}

export function salto(parametri: ParametriPaginazione): number {
  return (parametri.page - 1) * parametri.pageSize;
}
