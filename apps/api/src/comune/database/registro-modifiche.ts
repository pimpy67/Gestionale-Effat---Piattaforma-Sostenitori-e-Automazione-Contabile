import type { Prisma } from "@prisma/client";

// Registro delle modifiche (cap. 13, FR-IMP-01): chi, quando, quale campo, prima e dopo.
// Si chiama nella stessa transazione della scrittura: o si salvano tutte e due, o nessuna.
export async function registra(
  tx: Prisma.TransactionClient,
  autoreId: string,
  tabella: string,
  recordId: string,
  campo: string,
  prima: string | null,
  dopo: string | null,
): Promise<void> {
  await tx.registroModifiche.create({
    data: { utente_id: autoreId, tabella, record_id: recordId, campo, valore_precedente: prima, valore_nuovo: dopo },
  });
}

const comeTesto = (valore: unknown): string | null =>
  valore === null || valore === undefined ? null : valore instanceof Date ? valore.toISOString().slice(0, 10) : String(valore);

// Una riga di registro per ogni campo che cambia davvero. undefined = campo non inviato.
export async function registraCambi(tx: Prisma.TransactionClient, autoreId: string, tabella: string, riga: { id: string }, nuovi: Record<string, unknown>): Promise<void> {
  for (const [campo, valore] of Object.entries(nuovi)) {
    const prima = comeTesto((riga as Record<string, unknown>)[campo]);
    const dopo = comeTesto(valore);
    if (valore !== undefined && prima !== dopo) await registra(tx, autoreId, tabella, riga.id, campo, prima, dopo);
  }
}
