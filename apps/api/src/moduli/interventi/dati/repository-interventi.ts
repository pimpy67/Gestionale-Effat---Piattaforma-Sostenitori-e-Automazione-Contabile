import { Injectable } from "@nestjs/common";
import type { Prisma, StatoIntervento } from "@prisma/client";
import { PrismaService } from "../../../comune/database/prisma.service";
import { registra } from "../../../comune/database/registro-modifiche";
import { statoDopoLeProve } from "../dominio/avanzamento";

const DETTAGLI = {
  categoria: { select: { nome: true } },
  richiesta: { select: { codice: true, titolo: true } },
  bambino: { select: { id: true, codice: true, nome: true, villaggio: true, famiglia: { select: { moduli_consenso: true } } } },
  famiglia: { select: { id: true, codice: true, villaggio: true, moduli_consenso: true } },
  prove: { orderBy: [{ ordine: "asc" }, { nome: "asc" }], include: { contenuti: { orderBy: [{ ordine: "asc" }, { creato_il: "asc" }] } } },
} satisfies Prisma.InterventoInclude;
export type Intervento = Prisma.InterventoGetPayload<{ include: typeof DETTAGLI }>;

type Tx = Prisma.TransactionClient;

@Injectable()
export class RepositoryInterventi {
  constructor(private readonly prisma: PrismaService) {}

  // Da rendicontare: prima i più vecchi (VOL-03 AC-01). Rendicontati: prima gli ultimi.
  async elenca(rendicontati: boolean, parole: string[], creato_il: Prisma.InterventoWhereInput["creato_il"], pagina: number, dimensione: number) {
    const contiene = (contains: string) => ({ contains, mode: "insensitive" as const });
    const where: Prisma.InterventoWhereInput = {
      creato_il,
      stato: rendicontati ? "rendicontato" : { not: "rendicontato" },
      AND: parole.map((p) => ({
        OR: [
          { categoria: { nome: contiene(p) } },
          { richiesta: { OR: [{ codice: contiene(p) }, { titolo: contiene(p) }] } },
          { bambino: { OR: [{ codice: contiene(p) }, { nome: contiene(p) }, { villaggio: contiene(p) }] } },
          { famiglia: { OR: [{ codice: contiene(p) }, { villaggio: contiene(p) }] } },
        ],
      })),
    };
    const [totale, righe] = await this.prisma.$transaction([
      this.prisma.intervento.count({ where }),
      this.prisma.intervento.findMany({ where, include: DETTAGLI, orderBy: rendicontati ? [{ rendicontato_il: "desc" }, { id: "desc" }] : [{ creato_il: "asc" }, { id: "asc" }], skip: (pagina - 1) * dimensione, take: dimensione }),
    ]);
    return { totale, righe };
  }

  trova(id: string): Promise<Intervento | null> {
    return this.prisma.intervento.findUnique({ where: { id }, include: DETTAGLI });
  }

  // Solo se chi chiede l'ha finanziato (FR-VIS-01).
  mio(id: string, utenteId: string): Promise<Intervento | null> {
    return this.prisma.intervento.findFirst({ where: { id, quote: { some: { donazione: { stato: { in: ["dichiarata", "confermata"] }, sostenitore: { utente_id: utenteId } } } } }, include: DETTAGLI });
  }

  // false se è già rendicontato: da lì lo stato segue le prove.
  cambiaStato(id: string, stato: StatoIntervento, autoreId: string): Promise<boolean> {
    return this.prisma.$transaction(async (tx) => {
      const prima = await blocca(tx, id);
      if (!prima || prima === "rendicontato") return false;
      await salvaStato(tx, id, prima, stato, autoreId);
      return true;
    });
  }

  // false se nel frattempo la donazione è stata annullata e l'intervento non c'è più.
  aggiungiFile(intervento: Intervento, provaId: string, file: { tipo: "foto" | "documento"; percorso: string }, autoreId: string): Promise<boolean> {
    return this.prisma.$transaction((tx) => aggiungiProve(tx, intervento, provaId, [{ tipo: file.tipo, visibilita: "riservata", percorso_file: file.percorso }], autoreId));
  }

  // Una prova caricata per errore (VOL-01 AC-07): nel registro restano chi l'ha caricata e chi l'ha tolta.
  // Restituisce il percorso del file, null se non c'è.
  togliFile(interventoId: string, fileId: string, azione: { nascosto: boolean } | "elimina", autoreId: string): Promise<string | null> {
    return this.prisma.$transaction(async (tx) => {
      const stato = await blocca(tx, interventoId);
      const file = await tx.contenuto.findFirst({ where: { id: fileId, prova: { intervento_id: interventoId } } });
      if (!stato || !file) return null;
      if (azione === "elimina") {
        await tx.contenuto.delete({ where: { id: fileId } });
        await registra(tx, autoreId, "contenuto", fileId, "eliminazione", `prova caricata da ${file.autore_id}`, null);
      } else if (file.nascosto !== azione.nascosto) {
        await tx.contenuto.update({ where: { id: fileId }, data: { nascosto: azione.nascosto } });
        await registra(tx, autoreId, "contenuto", fileId, "nascosto", String(file.nascosto), String(azione.nascosto));
      }
      await aggiornaStato(tx, interventoId, stato, autoreId);
      return file.percorso_file;
    });
  }
}

// I file di una prova: uno dal gestionale, anche più di uno da un invio del bot.
export async function aggiungiProve(tx: Tx, intervento: Pick<Intervento, "id" | "bambino_id" | "famiglia_id">, provaId: string, file: Omit<Prisma.ContenutoUncheckedCreateInput, "autore_id">[], autoreId: string): Promise<boolean> {
  const stato = await blocca(tx, intervento.id);
  if (!stato) return false;
  for (const f of file) {
    const { id } = await tx.contenuto.create({ data: { ...f, prova_id: provaId, bambino_id: intervento.bambino_id, famiglia_id: intervento.famiglia_id, autore_id: autoreId } });
    await registra(tx, autoreId, "contenuto", id, "creazione", null, "prova caricata");
  }
  await aggiornaStato(tx, intervento.id, stato, autoreId);
  return true;
}

// Una modifica alla volta: due prove caricate insieme non si perdono il passaggio a "rendicontato".
async function blocca(tx: Tx, id: string): Promise<StatoIntervento | null> {
  const [riga] = await tx.$queryRaw<{ stato: StatoIntervento }[]>`SELECT stato::text AS stato FROM intervento WHERE id = ${id}::uuid FOR UPDATE`;
  return riga?.stato ?? null;
}

async function aggiornaStato(tx: Tx, id: string, prima: StatoIntervento, autoreId: string): Promise<void> {
  const prove = await tx.prova.findMany({ where: { intervento_id: id }, select: { _count: { select: { contenuti: { where: { nascosto: false } } } } } });
  await salvaStato(tx, id, prima, statoDopoLeProve(prima, prove.map((p) => p._count.contenuti > 0)), autoreId);
}

async function salvaStato(tx: Tx, id: string, prima: StatoIntervento, dopo: StatoIntervento, autoreId: string): Promise<void> {
  if (prima === dopo) return;
  await tx.intervento.update({ where: { id }, data: { stato: dopo, rendicontato_il: dopo === "rendicontato" ? new Date() : null, ...(dopo === "rendicontato" && { presa_in_carico_da: null, presa_in_carico_il: null }) } });
  await registra(tx, autoreId, "intervento", id, "stato", prima, dopo);
}
