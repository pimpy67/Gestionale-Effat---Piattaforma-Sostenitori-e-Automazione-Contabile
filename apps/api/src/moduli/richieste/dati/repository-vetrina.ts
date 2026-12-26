import { Injectable } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { PrismaService } from "../../../comune/database/prisma.service";

// Solo quello che serve alla vetrina: niente cognome, villaggio, genitore o sostenitore (FR-VIS-01).
export const IN_VETRINA = {
  categoria: { select: { id: true, nome: true } },
  bambino: { select: { nome: true, data_nascita: true, famiglia: { select: { moduli_consenso: true } } } },
  famiglia: { select: { moduli_consenso: true } },
  foto: {
    where: { contenuto: { visibilita: "pubblica", nascosto: false } },
    orderBy: { ordine: "asc" },
    select: { contenuto_id: true },
  },
} satisfies Prisma.RichiestaInclude;
export type RichiestaInVetrina = Prisma.RichiestaGetPayload<{ include: typeof IN_VETRINA }>;

export interface FiltriVetrina {
  categoriaId?: string;
  costoMassimoCentesimi?: number;
}

@Injectable()
export class RepositoryVetrina {
  constructor(private readonly prisma: PrismaService) {}

  async elenca(filtri: FiltriVetrina, sostenuteDal: Date, pagina: number, dimensione: number) {
    const where = { ...visibili(sostenuteDal), categoria_id: filtri.categoriaId, costo_centesimi: { lte: filtri.costoMassimoCentesimi } };
    const [totale, righe] = await this.prisma.$transaction([
      this.prisma.richiesta.count({ where }),
      this.prisma.richiesta.findMany({
        where,
        include: IN_VETRINA,
        orderBy: [{ stato: "asc" }, { approvata_il: "desc" }, { id: "desc" }], // prima le aperte, poi le sostenute
        skip: (pagina - 1) * dimensione,
        take: dimensione,
      }),
    ]);
    return { totale, righe };
  }

  trova(codice: string, sostenuteDal: Date): Promise<RichiestaInVetrina | null> {
    return this.prisma.richiesta.findFirst({ where: { codice, ...visibili(sostenuteDal) }, include: IN_VETRINA });
  }
}

const visibili = (sostenuteDal: Date) => ({ OR: [{ stato: "aperta" as const }, { stato: "sostenuta" as const, sostenuta_il: { gte: sostenuteDal } }] });
