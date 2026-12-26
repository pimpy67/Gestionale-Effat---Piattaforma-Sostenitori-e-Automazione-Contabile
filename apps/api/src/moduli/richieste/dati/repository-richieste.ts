import { Injectable } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { PrismaService } from "../../../comune/database/prisma.service";
import { registra, registraCambi } from "../../../comune/database/registro-modifiche";
import type { StatoRichiesta } from "../dominio/richieste";

const COMPLETA = {
  categoria: { select: { id: true, nome: true } },
  bambino: { select: { id: true, codice: true, nome: true, cognome: true, stato: true, famiglia_id: true } },
  famiglia: { select: { id: true, codice: true, genitore_tutore: true } },
} satisfies Prisma.RichiestaInclude;
export type RichiestaCompleta = Prisma.RichiestaGetPayload<{ include: typeof COMPLETA }>;

export interface DatiRichiesta {
  categoriaId: string;
  titolo: string;
  storia: string;
  costoCentesimi: number;
}

const MASSIMO_CANDIDATI = 10; // per tipo: se sono di più si scrive qualche lettera in più

@Injectable()
export class RepositoryRichieste {
  constructor(private readonly prisma: PrismaService) {}

  async elenca(stato: StatoRichiesta | undefined, pagina: number, dimensione: number) {
    const where = { stato };
    const [totale, righe] = await this.prisma.$transaction([
      this.prisma.richiesta.count({ where }),
      this.prisma.richiesta.findMany({ where, include: COMPLETA, orderBy: [{ creato_il: "desc" }, { id: "desc" }], skip: (pagina - 1) * dimensione, take: dimensione }),
    ]);
    return { totale, righe };
  }

  trova(id: string): Promise<RichiestaCompleta | null> {
    return this.prisma.richiesta.findUnique({ where: { id }, include: COMPLETA });
  }

  trovaCategoria(id: string) {
    return this.prisma.categoria.findUnique({ where: { id }, select: { tipo: true } });
  }

  trovaBambino(id: string) {
    return this.prisma.bambino.findUnique({ where: { id }, select: { stato: true } });
  }

  async esisteFamiglia(id: string): Promise<boolean> {
    return (await this.prisma.famiglia.count({ where: { id } })) > 0;
  }

  // Ogni parola deve comparire nel nome, nel cognome, nel codice o nel villaggio.
  cercaBambini(parole: string[]) {
    const contiene = (contains: string) => ({ contains, mode: "insensitive" as const });
    return this.prisma.bambino.findMany({
      where: { stato: "attivo", AND: parole.map((p) => ({ OR: [{ nome: contiene(p) }, { cognome: contiene(p) }, { codice: contiene(p) }, { villaggio: contiene(p) }] })) },
      select: { id: true, codice: true, nome: true, cognome: true, data_nascita: true, villaggio: true },
      orderBy: [{ nome: "asc" }, { id: "asc" }],
      take: MASSIMO_CANDIDATI,
    });
  }

  cercaFamiglie(parole: string[]) {
    const contiene = (contains: string) => ({ contains, mode: "insensitive" as const });
    return this.prisma.famiglia.findMany({
      where: { AND: parole.map((p) => ({ OR: [{ genitore_tutore: contiene(p) }, { codice: contiene(p) }, { villaggio: contiene(p) }] })) },
      select: { id: true, codice: true, genitore_tutore: true, villaggio: true },
      orderBy: [{ genitore_tutore: "asc" }, { id: "asc" }],
      take: MASSIMO_CANDIDATI,
    });
  }

  crea(dati: DatiRichiesta & { bambinoId?: string; famigliaId?: string }, autoreId: string): Promise<RichiestaCompleta> {
    return this.prisma.$transaction(async (tx) => {
      const riga = await tx.richiesta.create({
        data: {
          categoria_id: dati.categoriaId,
          bambino_id: dati.bambinoId,
          famiglia_id: dati.famigliaId,
          titolo: dati.titolo,
          storia: dati.storia,
          costo_centesimi: dati.costoCentesimi,
        },
        include: COMPLETA,
      });
      await registra(tx, autoreId, "richiesta", riga.id, "creazione", null, riga.titolo);
      return riga;
    });
  }

  // null se non è più una bozza: la condizione è nella scrittura, così un'approvazione nel frattempo non viene scavalcata.
  aggiornaBozza(id: string, dati: Partial<DatiRichiesta>, autoreId: string): Promise<RichiestaCompleta | null> {
    return this.prisma.$transaction(async (tx) => {
      const prima = await tx.richiesta.findUnique({ where: { id } });
      const data = colonne(dati);
      const { count } = await tx.richiesta.updateMany({ where: { id, stato: "bozza" }, data });
      if (!prima || count === 0) return null;
      await registraCambi(tx, autoreId, "richiesta", prima, data);
      return tx.richiesta.findUniqueOrThrow({ where: { id }, include: COMPLETA });
    });
  }

  // false se non è una bozza. Le foto collegate restano nella scheda del beneficiario: si toglie solo il collegamento.
  eliminaBozza(id: string, titolo: string, autoreId: string): Promise<boolean> {
    return this.prisma.$transaction(async (tx) => {
      await tx.fotoRichiesta.deleteMany({ where: { richiesta: { id, stato: "bozza" } } });
      const { count } = await tx.richiesta.deleteMany({ where: { id, stato: "bozza" } });
      if (count === 0) return false;
      await registra(tx, autoreId, "richiesta", id, "eliminazione", titolo, null);
      return true;
    });
  }
}

const colonne = (dati: Partial<DatiRichiesta>) => ({ categoria_id: dati.categoriaId, titolo: dati.titolo, storia: dati.storia, costo_centesimi: dati.costoCentesimi });
