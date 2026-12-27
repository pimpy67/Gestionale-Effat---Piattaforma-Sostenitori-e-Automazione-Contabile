import type { Prisma } from "@prisma/client";
import { PROVA_PREDEFINITA } from "../dominio/avanzamento";

// La checklist si copia nell'intervento: le modifiche di dopo valgono solo per quelli nuovi (FR-CAT-01).
export async function copiaChecklist(tx: Prisma.TransactionClient, categoriaId: string) {
  const voci = await tx.voceChecklist.findMany({ where: { categoria_id: categoriaId }, select: { id: true, nome: true, ordine: true } });
  return voci.length ? voci.map(({ id, nome, ordine }) => ({ voce_checklist_id: id, nome, ordine })) : [{ nome: PROVA_PREDEFINITA, ordine: 1 }];
}
