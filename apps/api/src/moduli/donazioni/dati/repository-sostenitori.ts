import { ConflictException, Injectable } from "@nestjs/common";
import type { Prisma, Sostenitore } from "@prisma/client";
import { PrismaService } from "../../../comune/database/prisma.service";
import { registraCambi } from "../../../comune/database/registro-modifiche";

export interface DatiFiscali {
  codice_fiscale?: string;
  telefono?: string | null;
  avente_diritto_nome?: string | null;
  avente_diritto_cognome?: string | null;
  avente_diritto_cf?: string | null;
  opposizione_agenzia_entrate?: boolean;
}

// Dati fiscali del sostenitore: li legge e li scrive solo lui, dalla sua identità (SOS-02 AC-05).
@Injectable()
export class RepositorySostenitori {
  constructor(private readonly prisma: PrismaService) {}

  async persona(utenteId: string) {
    const utente = await this.prisma.utente.findUniqueOrThrow({ where: { id: utenteId }, select: { nome: true, cognome: true, email: true, sostenitore: true } });
    return utente;
  }

  // Restituisce com'era e com'è: se cambia un codice fiscale parte l'avviso (FR-SEC-02).
  salva(utenteId: string, dati: DatiFiscali): Promise<{ prima: Sostenitore; dopo: Sostenitore }> {
    return this.prisma.$transaction(async (tx) => {
      const prima = await sostenitoreDi(tx, utenteId);
      const dopo = await tx.sostenitore.update({ where: { id: prima.id }, data: dati });
      await registraCambi(tx, utenteId, "sostenitore", prima, { ...dati });
      return { prima, dopo };
    });
  }
}

// L'anagrafica di chi dona: la prima volta si crea. Se in archivio c'è già quell'email si collega, perché chi
// entra ha dimostrato che l'indirizzo è suo (FR-REG-03). Blocca l'utente: due conferme insieme si mettono in fila.
export async function sostenitoreDi(tx: Prisma.TransactionClient, utenteId: string): Promise<Sostenitore> {
  await tx.$queryRaw`SELECT id FROM utente WHERE id = ${utenteId}::uuid FOR UPDATE`;
  const utente = await tx.utente.findUniqueOrThrow({ where: { id: utenteId }, include: { sostenitore: true } });
  if (utente.sostenitore) return utente.sostenitore;
  const inArchivio = await tx.sostenitore.findUnique({ where: { email: utente.email } });
  if (!inArchivio) return tx.sostenitore.create({ data: { utente_id: utenteId, nome: utente.nome, cognome: utente.cognome, email: utente.email } });
  if (inArchivio.utente_id || !utente.email_confermata_il) throw new ConflictException("Questa email è già collegata a un altro sostenitore: scrivi all'associazione.");
  return tx.sostenitore.update({ where: { id: inArchivio.id }, data: { utente_id: utenteId } });
}

// Chi dona dal gestionale ha un account, quindi un'email: manca solo a certi padrini storici (AMM-09).
export function emailDi(sostenitore: { email: string | null }): string {
  if (!sostenitore.email) throw new Error("Questo sostenitore non ha un'email.");
  return sostenitore.email;
}
