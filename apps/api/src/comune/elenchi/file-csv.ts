import { applyDecorators, StreamableFile } from "@nestjs/common";
import { ApiOkResponse, ApiProduces } from "@nestjs/swagger";
import { oggiInItalia } from "../../moduli/famiglie/dominio/uscita";
import { righeCsv, SEGNO_INIZIALE } from "./csv";

export const MASSIMO_RIGHE_CSV = 50_000;
export const RIGHE_PER_BLOCCO = 500;

export const giornoCsv = (data: Date | string | null): string | null => data && oggiInItalia(new Date(data)).split("-").reverse().join("/");
export const euroCsv = (centesimi: number | null): string | null => (centesimi === null ? null : (centesimi / 100).toFixed(2).replace(".", ","));

export const RispostaCsv = () => applyDecorators(ApiProduces("text/csv"), ApiOkResponse({ schema: { type: "string", format: "binary" } }));

// L'elenco si legge a blocchi e in memoria resta solo il testo: tutte le righe insieme, con i loro dettagli, riempivano il server.
// Il file parte quando è completo: un errore a metà non deve lasciare un file tagliato che sembra intero.
export async function fileCsv<T>(nome: string, colonne: string[], leggi: (pagina: number, quante: number) => Promise<{ righe: T[] }>, riga: (dati: T) => (string | null)[]): Promise<StreamableFile> {
  const pezzi = [Buffer.from(SEGNO_INIZIALE + righeCsv([colonne]), "utf8")];
  for (let pagina = 1; pagina <= MASSIMO_RIGHE_CSV / RIGHE_PER_BLOCCO; pagina++) {
    const { righe } = await leggi(pagina, RIGHE_PER_BLOCCO);
    pezzi.push(Buffer.from(righeCsv(righe.map(riga)), "utf8"));
    if (righe.length < RIGHE_PER_BLOCCO) break;
  }
  return new StreamableFile(Buffer.concat(pezzi), { type: "text/csv; charset=utf-8", disposition: `attachment; filename="${nome}.csv"` });
}
