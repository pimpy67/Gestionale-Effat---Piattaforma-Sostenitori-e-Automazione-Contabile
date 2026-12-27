import { Injectable } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { PrismaService } from "../../../comune/database/prisma.service";
import { registra } from "../../../comune/database/registro-modifiche";
import type { TipoCosa } from "../dominio/cose-da-fare";

export interface Cosa {
  tipo: TipoCosa;
  id: string;
  dal: Date;
  titolo: string;
  beneficiario: string | null;
  villaggio: string | null;
  dettaglio: string | null;
  incaricato_id: string | null;
  incaricato: string | null;
}

@Injectable()
export class RepositoryCoseDaFare {
  constructor(private readonly prisma: PrismaService) {}

  async permessi(utenteId: string): Promise<string[]> {
    return (await this.prisma.permessoVolontario.findMany({ where: { utente_id: utenteId }, select: { azione: true } })).map((p) => p.azione);
  }

  // Le voci dei tipi chiesti in un solo elenco, dalla più vecchia. "bozzeDi": solo le bozze create da questa persona.
  async elenca(tipi: TipoCosa[], villaggio: string | undefined, bozzeDi: string | null, aggiornatiPrimaDi: Date, pagina: number, dimensione: number): Promise<{ totale: number; righe: Cosa[] }> {
    if (!tipi.length) return { totale: 0, righe: [] };
    const beneficiario = Prisma.sql`COALESCE(b.nome || COALESCE(' (' || b.codice || ')', ''), f.codice)`;
    const parti: Record<TipoCosa, Prisma.Sql> = {
      prove: Prisma.sql`
        SELECT 'prove' AS tipo, i.id::text AS id, i.creato_il AS dal, COALESCE(r.titolo, c.nome) AS titolo, ${beneficiario} AS beneficiario, COALESCE(b.villaggio, f.villaggio) AS villaggio,
          (SELECT string_agg(p.nome, ', ' ORDER BY p.ordine, p.nome) FROM prova p WHERE p.intervento_id = i.id AND NOT EXISTS (SELECT 1 FROM contenuto k WHERE k.prova_id = p.id AND NOT k.nascosto)) AS dettaglio,
          u.id::text AS incaricato_id, concat_ws(' ', u.nome, u.cognome) AS incaricato
        FROM intervento i JOIN categoria c ON c.id = i.categoria_id LEFT JOIN richiesta r ON r.id = i.richiesta_id LEFT JOIN bambino b ON b.id = i.bambino_id LEFT JOIN famiglia f ON f.id = i.famiglia_id LEFT JOIN utente u ON u.id = i.presa_in_carico_da
        WHERE i.stato <> 'rendicontato'`,
      // Una prova di un aiuto non è un aggiornamento della scheda: il padrino non la vede.
      scheda: Prisma.sql`
        SELECT 'scheda', s.codice, s.dal, s.nome, s.nome || ' (' || s.codice || ')', s.villaggio, NULL, NULL, NULL
        FROM (SELECT b.codice, b.nome, b.villaggio, GREATEST(b.creato_il, (SELECT max(k.creato_il) FROM contenuto k WHERE k.bambino_id = b.id AND k.prova_id IS NULL)) AS dal FROM bambino b WHERE b.stato = 'attivo' AND b.codice IS NOT NULL) s
        WHERE s.dal < ${aggiornatiPrimaDi}`,
      bozza: Prisma.sql`
        SELECT 'bozza', r.id::text, r.creato_il, r.titolo, ${beneficiario}, COALESCE(b.villaggio, f.villaggio), r.nota_rimando, NULL, NULL
        FROM richiesta r LEFT JOIN bambino b ON b.id = r.bambino_id LEFT JOIN famiglia f ON f.id = r.famiglia_id
        WHERE r.stato = 'bozza' AND (r.nota_rimando IS NOT NULL OR btrim(r.storia) = '')
        ${bozzeDi ? Prisma.sql`AND EXISTS (SELECT 1 FROM registro_modifiche m WHERE m.tabella = 'richiesta' AND m.campo = 'creazione' AND m.record_id = r.id AND m.utente_id = ${bozzeDi}::uuid)` : Prisma.empty}`,
    };
    const tutte = Prisma.sql`SELECT * FROM (${Prisma.join(tipi.map((t) => parti[t]), " UNION ALL ")}) AS v (tipo, id, dal, titolo, beneficiario, villaggio, dettaglio, incaricato_id, incaricato)
      ${villaggio ? Prisma.sql`WHERE strpos(lower(v.villaggio), lower(${villaggio})) > 0` : Prisma.empty}`;
    const [[conto], righe] = await this.prisma.$transaction([
      this.prisma.$queryRaw<{ totale: number }[]>`SELECT count(*)::int AS totale FROM (${tutte}) t`,
      this.prisma.$queryRaw<Cosa[]>`${tutte} ORDER BY dal, id LIMIT ${dimensione} OFFSET ${(pagina - 1) * dimensione}`,
    ]);
    return { totale: conto!.totale, righe };
  }

  // Chi può caricare le prove, per riassegnare una voce.
  volontari() {
    return this.prisma.utente.findMany({ where: { stato: "attivo", ruoli: { some: { ruolo: "volontario" } }, permessi: { some: { azione: "carica_prove" } } }, select: { id: true, nome: true, cognome: true }, orderBy: [{ nome: "asc" }, { cognome: "asc" }] });
  }

  // "sopra": l'amministratore può togliere la voce a chi l'ha già presa. false se non si può più prendere.
  prendi(id: string, chiId: string, sopra: boolean, adesso: Date, autoreId: string): Promise<boolean> {
    return this.prisma.$transaction(async (tx) => {
      const prima = await tx.intervento.findUnique({ where: { id }, select: { presa_in_carico_da: true } });
      const { count } = await tx.intervento.updateMany({
        where: { id, stato: { not: "rendicontato" }, ...(sopra ? {} : { OR: [{ presa_in_carico_da: null }, { presa_in_carico_da: chiId }] }) },
        data: { presa_in_carico_da: chiId, presa_in_carico_il: adesso },
      });
      if (count) await registra(tx, autoreId, "intervento", id, "presa_in_carico_da", prima?.presa_in_carico_da ?? null, chiId);
      return count > 0;
    });
  }

  // "di": solo se l'ha presa questa persona.
  lascia(id: string, di: string | null, autoreId: string): Promise<boolean> {
    return this.prisma.$transaction(async (tx) => {
      const prima = await tx.intervento.findUnique({ where: { id }, select: { presa_in_carico_da: true } });
      const { count } = await tx.intervento.updateMany({ where: { id, presa_in_carico_da: di ?? { not: null } }, data: { presa_in_carico_da: null, presa_in_carico_il: null } });
      if (count) await registra(tx, autoreId, "intervento", id, "presa_in_carico_da", prima?.presa_in_carico_da ?? null, null);
      return count > 0;
    });
  }

  // Prese in carico prima della data e senza prove nuove da allora (VOL-03 AC-06).
  ferme(primaDi: Date) {
    return this.prisma.intervento.findMany({
      where: { stato: { not: "rendicontato" }, presa_in_carico_il: { lte: primaDi }, prove: { none: { contenuti: { some: { creato_il: { gt: primaDi } } } } } },
      select: { id: true, presa_in_carico_il: true, categoria: { select: { nome: true } }, richiesta: { select: { codice: true, titolo: true } }, incaricato: { select: { nome: true, cognome: true } } },
    });
  }

  // La voce torna libera e l'amministratore riceve una segnalazione. false se nel frattempo è cambiata.
  libera(id: string, presaIl: Date, descrizione: string): Promise<boolean> {
    return this.prisma.$transaction(async (tx) => {
      const { count } = await tx.intervento.updateMany({ where: { id, presa_in_carico_il: presaIl }, data: { presa_in_carico_da: null, presa_in_carico_il: null } });
      if (count) await tx.segnalazione.create({ data: { tipo: "presa_in_carico_scaduta", descrizione, tabella: "intervento", record_id: id } });
      return count > 0;
    });
  }
}
