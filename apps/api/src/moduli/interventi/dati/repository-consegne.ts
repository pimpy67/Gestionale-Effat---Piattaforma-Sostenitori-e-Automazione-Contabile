import { Injectable } from "@nestjs/common";
import type { Prisma } from "@prisma/client";
import { PrismaService } from "../../../comune/database/prisma.service";
import { registra } from "../../../comune/database/registro-modifiche";
import { copiaChecklist } from "./checklist";

const PAGATE = ["dichiarata", "confermata"] as const;

// Consegne delle voci fisse (VOL-01 AC-04, FR-INT-08): si rendicontano le donazioni, non si contano i pezzi.
@Injectable()
export class RepositoryConsegne {
  constructor(private readonly prisma: PrismaService) {}

  // Le voci fisse con donazioni che aspettano una consegna: quante sono e da quando.
  async inAttesa(): Promise<{ id: string; nome: string; donazioni: number; dal: Date }[]> {
    return this.prisma.$queryRaw`
      SELECT c.id, c.nome, count(DISTINCT d.id)::int AS donazioni, min(d.pagata_il) AS dal
      FROM quota_donazione q JOIN donazione d ON d.id = q.donazione_id JOIN categoria c ON c.id = q.categoria_id
      WHERE q.intervento_id IS NULL AND c.tipo = 'voce_fissa' AND d.stato IN ('dichiarata', 'confermata')
      GROUP BY c.id, c.nome ORDER BY dal, c.nome`;
  }

  // Per codice, villaggio o nome di un bambino. Il genitore o tutore non si cerca e non si mostra: il volontario non lo vede.
  cercaFamiglie(parole: string[]) {
    const contiene = (contains: string) => ({ contains, mode: "insensitive" as const });
    return this.prisma.famiglia.findMany({
      where: { codice: { not: null }, AND: parole.map((p) => ({ OR: [{ codice: contiene(p) }, { villaggio: contiene(p) }, { bambini: { some: { nome: contiene(p) } } }] })) },
      select: { codice: true, villaggio: true, bambini: { select: { nome: true }, orderBy: { nome: "asc" } }, moduli_consenso: true },
      orderBy: { codice: "asc" },
      take: 20,
    });
  }

  registra(categoriaId: string, codiceFamiglia: string, autoreId: string): Promise<{ id: string } | "famiglia" | "nessuna"> {
    return this.prisma.$transaction((tx) => registraConsegna(tx, categoriaId, codiceFamiglia, autoreId));
  }

  // Una consegna registrata per errore: le donazioni tornano in attesa. Solo se non ha prove, nemmeno nascoste.
  annulla(id: string, autoreId: string): Promise<boolean> {
    return this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT 1 FROM intervento WHERE id = ${id}::uuid FOR UPDATE`;
      const consegna = await tx.intervento.findFirst({ where: { id, richiesta_id: null, categoria: { tipo: "voce_fissa" }, prove: { none: { contenuti: { some: {} } } } }, select: { famiglia: { select: { codice: true } } } });
      if (!consegna) return false;
      await tx.quotaDonazione.updateMany({ where: { intervento_id: id }, data: { intervento_id: null } });
      await tx.prova.deleteMany({ where: { intervento_id: id } });
      await tx.intervento.delete({ where: { id } });
      await registra(tx, autoreId, "intervento", id, "eliminazione", `consegna a ${consegna.famiglia?.codice}`, null);
      return true;
    });
  }
}

// La consegna raccoglie tutte le donazioni di quella voce ancora da rendicontare.
export async function registraConsegna(tx: Prisma.TransactionClient, categoriaId: string, codiceFamiglia: string, autoreId: string): Promise<{ id: string } | "famiglia" | "nessuna"> {
  const famiglia = await tx.famiglia.findUnique({ where: { codice: codiceFamiglia }, select: { id: true } });
  if (!famiglia) return "famiglia";
  // Blocca le donazioni: una seconda consegna o un annullamento nello stesso momento aspettano.
  await tx.$queryRaw`SELECT d.id FROM donazione d WHERE d.stato IN ('dichiarata', 'confermata') AND EXISTS (SELECT 1 FROM quota_donazione q WHERE q.donazione_id = d.id AND q.categoria_id = ${categoriaId}::uuid AND q.intervento_id IS NULL) ORDER BY d.id FOR UPDATE`;
  const quote = await tx.quotaDonazione.findMany({ where: { categoria_id: categoriaId, categoria: { tipo: "voce_fissa" }, intervento_id: null, donazione: { stato: { in: [...PAGATE] } } }, select: { id: true, importo_centesimi: true } });
  if (!quote.length) return "nessuna";
  const intervento = await tx.intervento.create({
    data: { categoria_id: categoriaId, famiglia_id: famiglia.id, stato: "realizzato", costo_centesimi: quote.reduce((somma, q) => somma + q.importo_centesimi, 0), prove: { create: await copiaChecklist(tx, categoriaId) } },
    select: { id: true },
  });
  await tx.quotaDonazione.updateMany({ where: { id: { in: quote.map((q) => q.id) } }, data: { intervento_id: intervento.id } });
  await registra(tx, autoreId, "intervento", intervento.id, "creazione", null, `consegna a ${codiceFamiglia}, quote: ${quote.length}`);
  return intervento;
}
