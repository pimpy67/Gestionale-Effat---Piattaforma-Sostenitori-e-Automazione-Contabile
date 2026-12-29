import { Injectable } from "@nestjs/common";
import type { Prisma } from "@prisma/client";
import { PrismaService } from "../../../comune/database/prisma.service";
import { registra } from "../../../comune/database/registro-modifiche";
import { componiImpostazioni, DEFINIZIONI, definizione, erroriInsieme, type Impostazioni } from "../dominio/impostazioni";

type Db = Pick<Prisma.TransactionClient, "impostazione">;
export interface TestoScritto {
  oggetto: string;
  testo: string;
}
const chiaveEmail = (modello: string) => `email.${modello}`;

async function scelte(db: Db): Promise<Map<string, string>> {
  const righe = await db.impostazione.findMany({ where: { chiave: { in: DEFINIZIONI.map((d) => d.chiave) } } });
  return new Map(righe.map((r) => [r.chiave, String(r.valore)]));
}

// Per chi è già dentro una transazione.
export const leggiImpostazioni = async (db: Db): Promise<Impostazioni> => componiImpostazioni(await scelte(db));

// Si rilegge ogni volta: una modifica vale subito, nell'API e nel worker.
@Injectable()
export class RepositoryImpostazioni {
  constructor(private readonly prisma: PrismaService) {}

  leggi(): Promise<Impostazioni> {
    return leggiImpostazioni(this.prisma);
  }

  scelte(): Promise<Map<string, string>> {
    return scelte(this.prisma);
  }

  // Restituisce gli errori fra un valore e l'altro; se ce ne sono non salva nulla. Ogni cambio resta nel registro (AC-05).
  salva(nuovi: { chiave: string; valore: string }[], autoreId: string): Promise<{ campo: string; messaggio: string }[]> {
    return this.prisma.$transaction(async (tx) => {
      const attuali = await scelte(tx);
      const errori = erroriInsieme(componiImpostazioni(new Map([...attuali, ...nuovi.map((n) => [n.chiave, n.valore] as const)])));
      if (errori.length) return errori;
      for (const { chiave, valore } of nuovi) {
        const prima = attuali.get(chiave) ?? definizione(chiave)!.predefinito;
        if (prima === valore) continue;
        const { id } = await tx.impostazione.upsert({ where: { chiave }, create: { chiave, valore }, update: { valore } });
        await registra(tx, autoreId, "impostazione", id, chiave, prima, valore);
      }
      return [];
    });
  }

  // I testi delle email riscritti dall'amministratore; per gli altri vale il modello iniziale.
  async testiEmail(): Promise<Map<string, TestoScritto>> {
    const righe = await this.prisma.impostazione.findMany({ where: { chiave: { startsWith: chiaveEmail("") } } });
    return new Map(righe.map((r) => [r.chiave.slice(chiaveEmail("").length), r.valore as unknown as TestoScritto]));
  }

  async testoEmail(modello: string): Promise<TestoScritto | null> {
    const riga = await this.prisma.impostazione.findUnique({ where: { chiave: chiaveEmail(modello) } });
    return (riga?.valore as unknown as TestoScritto) ?? null;
  }

  // null rimette il modello iniziale.
  async salvaTestoEmail(modello: string, nuovo: TestoScritto | null, iniziale: TestoScritto, autoreId: string): Promise<void> {
    const chiave = chiaveEmail(modello);
    const comeTesto = (t: TestoScritto) => `${t.oggetto}\n\n${t.testo}`;
    await this.prisma.$transaction(async (tx) => {
      const riga = await tx.impostazione.findUnique({ where: { chiave } });
      const prima = (riga?.valore as unknown as TestoScritto) ?? iniziale;
      const dopo = nuovo ?? iniziale;
      if (comeTesto(prima) === comeTesto(dopo)) return;
      const valore = { oggetto: dopo.oggetto, testo: dopo.testo };
      const { id } = await tx.impostazione.upsert({ where: { chiave }, create: { chiave, valore }, update: { valore } });
      await registra(tx, autoreId, "impostazione", id, chiave, comeTesto(prima), comeTesto(dopo));
      if (!nuovo) await tx.impostazione.delete({ where: { id } });
    });
  }
}
