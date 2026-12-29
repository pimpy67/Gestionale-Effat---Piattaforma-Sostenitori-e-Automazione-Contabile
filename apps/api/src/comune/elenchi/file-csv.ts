import { applyDecorators, StreamableFile } from "@nestjs/common";
import { ApiOkResponse, ApiProduces } from "@nestjs/swagger";
import { oggiInItalia } from "../../moduli/famiglie/dominio/uscita";
import { inCsv } from "./csv";

export const MASSIMO_RIGHE_CSV = 50_000;

export const giornoCsv = (data: Date | string | null): string | null => data && oggiInItalia(new Date(data)).split("-").reverse().join("/");
export const euroCsv = (centesimi: number | null): string | null => (centesimi === null ? null : (centesimi / 100).toFixed(2).replace(".", ","));

export const RispostaCsv = () => applyDecorators(ApiProduces("text/csv"), ApiOkResponse({ schema: { type: "string", format: "binary" } }));

export function fileCsv(nome: string, colonne: string[], righe: (string | null)[][]): StreamableFile {
  return new StreamableFile(Buffer.from(inCsv([colonne, ...righe]), "utf8"), { type: "text/csv; charset=utf-8", disposition: `attachment; filename="${nome}.csv"` });
}
