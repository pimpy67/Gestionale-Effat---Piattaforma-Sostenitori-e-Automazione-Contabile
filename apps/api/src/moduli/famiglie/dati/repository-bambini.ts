import { Injectable } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { PrismaService } from "../../../comune/database/prisma.service";
import { registra, registraCambi } from "../../../comune/database/registro-modifiche";

// Solo i dati non sensibili: cognome e genitore o tutore non si leggono nemmeno dal database (FR-RUO-02, Allegato B).
const NON_SENSIBILI = {
  id: true,
  codice: true,
  nome: true,
  data_nascita: true, // esce solo come età
  villaggio: true,
  scuola: true,
  classe: true,
  storia: true,
  stato: true,
  uscito_il: true,
  motivo_uscita: true,
  famiglia: { select: { codice: true, distretto: true } },
} satisfies Prisma.BambinoSelect;
export type BambinoNonSensibile = Prisma.BambinoGetPayload<{ select: typeof NON_SENSIBILI }>;

export interface ModificheScheda {
  scuola?: string | null;
  classe?: string | null;
  storia?: string | null;
}

// Le schede dei bambini con il codice, cioè confermate: quelle ancora da confermare le segue l'amministratore.
@Injectable()
export class RepositoryBambini {
  constructor(private readonly prisma: PrismaService) {}

  async elenca(parole: string[], pagina: number, dimensione: number) {
    const contiene = (contains: string) => ({ contains, mode: "insensitive" as const });
    const where: Prisma.BambinoWhereInput = {
      codice: { not: null },
      AND: parole.map((p) => ({ OR: [{ nome: contiene(p) }, { codice: contiene(p) }, { villaggio: contiene(p) }, { famiglia: { codice: contiene(p) } }] })),
    };
    const [totale, righe] = await this.prisma.$transaction([
      this.prisma.bambino.count({ where }),
      this.prisma.bambino.findMany({
        where,
        select: NON_SENSIBILI,
        orderBy: [{ stato: "asc" }, { nome: "asc" }, { id: "asc" }], // prima gli attivi
        skip: (pagina - 1) * dimensione,
        take: dimensione,
      }),
    ]);
    return { totale, righe };
  }

  // La lettura della scheda lascia traccia (NFR-08).
  async leggi(codice: string, autoreId: string): Promise<BambinoNonSensibile | null> {
    const bambino = await this.prisma.bambino.findUnique({ where: { codice }, select: NON_SENSIBILI });
    if (bambino) await registra(this.prisma, autoreId, "bambino", bambino.id, "accesso", null, "scheda letta");
    return bambino;
  }

  aggiorna(codice: string, dati: ModificheScheda, autoreId: string): Promise<BambinoNonSensibile | null> {
    return this.prisma.$transaction(async (tx) => {
      const prima = await tx.bambino.findUnique({ where: { codice }, select: NON_SENSIBILI });
      if (!prima) return null;
      await registraCambi(tx, autoreId, "bambino", prima, { ...dati });
      return tx.bambino.update({ where: { codice }, data: dati, select: NON_SENSIBILI });
    });
  }
}
