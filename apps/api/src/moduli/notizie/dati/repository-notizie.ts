import { Injectable } from "@nestjs/common";
import type { Notizia } from "@prisma/client";
import { PrismaService } from "../../../comune/database/prisma.service";
import { registra, registraCambi } from "../../../comune/database/registro-modifiche";

const MASSIMO = 100; // sono avvisi brevi: i più vecchi non servono

export interface DatiNotizia {
  titolo: string;
  testo: string;
  link_newsletter: string | null;
  fine_il: Date | null; // l'ultimo giorno in cui si vede
}

@Injectable()
export class RepositoryNotizie {
  constructor(private readonly prisma: PrismaService) {}

  // Senza "oggi" anche quelle finite. Una notizia si vede fino a tutto il giorno di fine.
  elenca(oggi?: Date): Promise<Notizia[]> {
    return this.prisma.notizia.findMany({
      where: oggi ? { OR: [{ fine_il: null }, { fine_il: { gte: oggi } }] } : undefined,
      orderBy: [{ pubblicata_il: "desc" }, { id: "desc" }],
      take: MASSIMO,
    });
  }

  crea(dati: DatiNotizia, autoreId: string): Promise<Notizia> {
    return this.prisma.$transaction(async (tx) => {
      const notizia = await tx.notizia.create({ data: { ...dati, autore_id: autoreId, pubblicata_il: new Date() } });
      await registra(tx, autoreId, "notizia", notizia.id, "creata", null, notizia.titolo);
      return notizia;
    });
  }

  // null se non esiste.
  aggiorna(id: string, dati: Partial<DatiNotizia>, autoreId: string): Promise<Notizia | null> {
    return this.prisma.$transaction(async (tx) => {
      const prima = await tx.notizia.findUnique({ where: { id } });
      if (!prima) return null;
      await registraCambi(tx, autoreId, "notizia", prima, { ...dati });
      return tx.notizia.update({ where: { id }, data: dati });
    });
  }

  cancella(id: string, autoreId: string): Promise<boolean> {
    return this.prisma.$transaction(async (tx) => {
      const prima = await tx.notizia.findUnique({ where: { id } });
      if (!prima || (await tx.notizia.deleteMany({ where: { id } })).count === 0) return false;
      await registra(tx, autoreId, "notizia", id, "cancellata", prima.titolo, null);
      return true;
    });
  }
}
