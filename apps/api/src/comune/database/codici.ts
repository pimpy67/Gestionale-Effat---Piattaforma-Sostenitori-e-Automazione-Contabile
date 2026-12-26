import type { Prisma } from "@prisma/client";

const SEQUENZE = { FAM: "seq_codice_famiglia", BAM: "seq_codice_bambino", RIC: "seq_codice_richiesta" } as const;

// Codici progressivi e mai riutilizzati (FR-COD-01): FAM-0045, BAM-0215, RIC-0042.
// La sequenza del database non torna indietro, nemmeno se la transazione fallisce.
export async function prossimoCodice(tx: Prisma.TransactionClient, prefisso: keyof typeof SEQUENZE): Promise<string> {
  const [{ n }] = await tx.$queryRaw<[{ n: bigint }]>`SELECT nextval(${SEQUENZE[prefisso]}::text::regclass) AS n`;
  return `${prefisso}-${n.toString().padStart(4, "0")}`;
}
