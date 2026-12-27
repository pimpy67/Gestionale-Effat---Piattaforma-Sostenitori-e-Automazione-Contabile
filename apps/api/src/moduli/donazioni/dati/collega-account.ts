import type { Prisma } from "@prisma/client";
import { diventaSostenitore } from "./repository-donazioni";

// Chi conferma l'email ha dimostrato che è sua: se in archivio c'è un padrino storico con lo stesso indirizzo,
// ritrova le sue adozioni (FR-REG-03, AMM-09 AC-04). Mai sulla base del solo nome.
export async function collegaPadrinoStorico(tx: Prisma.TransactionClient, utenteId: string): Promise<void> {
  await tx.$queryRaw`SELECT id FROM utente WHERE id = ${utenteId}::uuid FOR UPDATE`;
  const utente = await tx.utente.findUniqueOrThrow({ where: { id: utenteId }, include: { sostenitore: true } });
  if (utente.sostenitore || !utente.email_confermata_il) return;
  const { count } = await tx.sostenitore.updateMany({ where: { email: utente.email, utente_id: null, padrino_storico: true }, data: { utente_id: utenteId } });
  if (count) await diventaSostenitore(tx, utenteId);
}
