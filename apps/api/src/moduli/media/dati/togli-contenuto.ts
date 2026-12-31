import type { Contenuto, Prisma } from "@prisma/client";
import { registra } from "../../../comune/database/registro-modifiche";

export type AzioneContenuto = { nascosto: boolean } | "elimina";

// Nasconde, mostra di nuovo o elimina un contenuto (FR-FOTO-01). Nel registro resta chi lo aveva caricato e chi l'ha tolto.
// Il file sul disco si elimina dopo, quando la transazione è riuscita.
export async function togliContenuto(tx: Prisma.TransactionClient, contenuto: Contenuto, azione: AzioneContenuto, autoreId: string): Promise<void> {
  const { id } = contenuto;
  if (azione === "elimina") {
    await tx.fotoRichiesta.deleteMany({ where: { contenuto_id: id } }); // sparisce anche dalla vetrina
    await tx.contenuto.delete({ where: { id } });
    await registra(tx, autoreId, "contenuto", id, "eliminazione", `${contenuto.prova_id ? "prova" : contenuto.tipo} caricata da ${contenuto.autore_id}`, null);
  } else if (contenuto.nascosto !== azione.nascosto) {
    await tx.contenuto.update({ where: { id }, data: { nascosto: azione.nascosto } });
    await registra(tx, autoreId, "contenuto", id, "nascosto", String(contenuto.nascosto), String(azione.nascosto));
  }
}
