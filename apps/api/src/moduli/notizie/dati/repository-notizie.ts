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

  // Il percorso della foto di prima, da eliminare dall'archivio. undefined se la notizia non esiste.
  cambiaFoto(id: string, percorso: string | null, autoreId: string): Promise<string | null | undefined> {
    return this.prisma.$transaction(async (tx) => {
      // La riga resta bloccata fino alla fine: due caricamenti insieme non lasciano file orfani.
      const [prima] = await tx.$queryRaw<{ percorso_foto: string | null }[]>`SELECT percorso_foto FROM notizia WHERE id = ${id}::uuid FOR UPDATE`;
      if (!prima) return undefined;
      await tx.notizia.update({ where: { id }, data: { percorso_foto: percorso } });
      await registraCambi(tx, autoreId, "notizia", { id, ...prima }, { percorso_foto: percorso });
      return prima.percorso_foto;
    });
  }

  // La notizia cancellata, per eliminarne anche la foto. null se non esiste.
  cancella(id: string, autoreId: string): Promise<Notizia | null> {
    return this.prisma.$transaction(async (tx) => {
      const [bloccata] = await tx.$queryRaw<{ id: string }[]>`SELECT id FROM notizia WHERE id = ${id}::uuid FOR UPDATE`;
      if (!bloccata) return null;
      const prima = await tx.notizia.delete({ where: { id } });
      await registra(tx, autoreId, "notizia", id, "cancellata", prima.titolo, null);
      return prima;
    });
  }
}
