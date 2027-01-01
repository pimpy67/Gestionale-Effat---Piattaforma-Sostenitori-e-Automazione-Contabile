import { Injectable } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { PrismaService } from "../../../comune/database/prisma.service";
import { registra, registraCambi } from "../../../comune/database/registro-modifiche";

// Accesso ai dati del catalogo (cap. 12): query e registro delle modifiche (FR-IMP-01), nessuna regola.
const CON_VOCI = { voci_checklist: { orderBy: [{ ordine: "asc" as const }, { nome: "asc" as const }] } };

export type CategoriaConVoci = Prisma.CategoriaGetPayload<{ include: typeof CON_VOCI }>;

export interface DatiCategoria {
  nome?: string;
  tipo?: "richiesta_personale" | "voce_fissa" | "solo_social";
  gruppo?: string | null;
  costoListinoCentesimi?: number | null;
  capitoloId?: string;
  inVetrina?: boolean;
  adozione?: boolean;
  frase?: string | null;
  inEvidenzaFinoAl?: Date | null;
}

export function eCollisione(errore: unknown): boolean {
  return errore instanceof Prisma.PrismaClientKnownRequestError && errore.code === "P2002";
}

@Injectable()
export class RepositoryCategorie {
  constructor(private readonly prisma: PrismaService) {}

  async elenca(soloVetrina: boolean): Promise<CategoriaConVoci[]> {
    return this.prisma.categoria.findMany({
      where: soloVetrina ? { in_vetrina: true } : undefined,
      include: CON_VOCI,
      orderBy: [{ gruppo: "asc" }, { nome: "asc" }],
    });
  }

  async trova(id: string): Promise<CategoriaConVoci | null> {
    return this.prisma.categoria.findUnique({ where: { id }, include: CON_VOCI });
  }

  async elencaCapitoli(): Promise<{ id: string; nome: string }[]> {
    return this.prisma.capitolo.findMany({ select: { id: true, nome: true }, orderBy: { nome: "asc" } });
  }

  async trovaCapitolo(id: string): Promise<boolean> {
    return (await this.prisma.capitolo.count({ where: { id } })) > 0;
  }

  // Quante volte la categoria è già stata usata: se è zero, si può cancellare.
  async usi(id: string): Promise<number> {
    const conteggi = await this.prisma.categoria.findUniqueOrThrow({
      where: { id },
      select: { _count: { select: { richieste: true, interventi: true, quote_in_attesa: true, crediti: true, carrello: true, preferiti: true } } },
    });
    return Object.values(conteggi._count).reduce((somma, n) => somma + n, 0);
  }

  async crea(dati: Required<Pick<DatiCategoria, "nome" | "tipo" | "capitoloId">> & DatiCategoria, autoreId: string): Promise<CategoriaConVoci> {
    return this.prisma.$transaction(async (tx) => {
      const riga = await tx.categoria.create({
        data: {
          nome: dati.nome,
          tipo: dati.tipo,
          gruppo: dati.gruppo ?? null,
          costo_listino_centesimi: dati.costoListinoCentesimi ?? null,
          capitolo_id: dati.capitoloId,
          in_vetrina: dati.inVetrina ?? true,
          adozione: dati.adozione ?? false,
          frase: dati.frase ?? null,
          in_evidenza_fino_al: dati.inEvidenzaFinoAl ?? null,
        },
        include: CON_VOCI,
      });
      await registra(tx, autoreId, "categoria", riga.id, "creazione", null, riga.nome);
      return riga;
    });
  }

  // Ogni campo cambiato va nel registro con il valore precedente e il nuovo (FR-IMP-01).
  async aggiorna(id: string, cambiamenti: Array<{ campo: string; precedente: string | null; nuovo: string | null }>, dati: DatiCategoria, autoreId: string) {
    return this.prisma.$transaction(async (tx) => {
      const riga = await tx.categoria.update({
        where: { id },
        data: {
          nome: dati.nome,
          tipo: dati.tipo,
          gruppo: dati.gruppo,
          costo_listino_centesimi: dati.costoListinoCentesimi,
          capitolo_id: dati.capitoloId,
          in_vetrina: dati.inVetrina,
          adozione: dati.adozione,
          frase: dati.frase,
          in_evidenza_fino_al: dati.inEvidenzaFinoAl,
        },
        include: CON_VOCI,
      });
      for (const c of cambiamenti) await registra(tx, autoreId, "categoria", id, c.campo, c.precedente, c.nuovo);
      return riga;
    });
  }

  // Il percorso della foto di prima, da eliminare dall'archivio. undefined se la categoria non esiste.
  cambiaFoto(id: string, percorso: string | null, autoreId: string): Promise<string | null | undefined> {
    return this.prisma.$transaction(async (tx) => {
      // La riga resta bloccata fino alla fine: due caricamenti insieme non lasciano file orfani.
      const [prima] = await tx.$queryRaw<{ percorso_foto: string | null }[]>`SELECT percorso_foto FROM categoria WHERE id = ${id}::uuid FOR UPDATE`;
      if (!prima) return undefined;
      await tx.categoria.update({ where: { id }, data: { percorso_foto: percorso } });
      await registraCambi(tx, autoreId, "categoria", { id, ...prima }, { percorso_foto: percorso });
      return prima.percorso_foto;
    });
  }

  async elimina(id: string, nome: string, autoreId: string): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      await tx.voceChecklist.deleteMany({ where: { categoria_id: id } });
      await tx.categoria.delete({ where: { id } });
      await registra(tx, autoreId, "categoria", id, "eliminazione", nome, null);
    });
  }

  async creaVoce(categoriaId: string, dati: { nome: string; ordine: number }, autoreId: string) {
    return this.prisma.$transaction(async (tx) => {
      const voce = await tx.voceChecklist.create({ data: { categoria_id: categoriaId, nome: dati.nome, ordine: dati.ordine } });
      await registra(tx, autoreId, "voce_checklist", voce.id, "creazione", null, voce.nome);
      return voce;
    });
  }

  async trovaVoce(categoriaId: string, voceId: string) {
    return this.prisma.voceChecklist.findFirst({ where: { id: voceId, categoria_id: categoriaId } });
  }

  async aggiornaVoce(voceId: string, cambiamenti: Array<{ campo: string; precedente: string | null; nuovo: string | null }>, dati: { nome?: string; ordine?: number }, autoreId: string) {
    return this.prisma.$transaction(async (tx) => {
      const voce = await tx.voceChecklist.update({ where: { id: voceId }, data: { nome: dati.nome, ordine: dati.ordine } });
      for (const c of cambiamenti) await registra(tx, autoreId, "voce_checklist", voceId, c.campo, c.precedente, c.nuovo);
      return voce;
    });
  }

  async eliminaVoce(voceId: string, nome: string, autoreId: string): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      await tx.voceChecklist.delete({ where: { id: voceId } });
      await registra(tx, autoreId, "voce_checklist", voceId, "eliminazione", nome, null);
    });
  }
}
