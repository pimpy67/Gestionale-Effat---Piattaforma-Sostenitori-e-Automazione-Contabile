import { Injectable } from "@nestjs/common";
import type { StatoSegnalazione } from "@prisma/client";
import { PrismaService } from "../../../comune/database/prisma.service";
import { registra } from "../../../comune/database/registro-modifiche";

// Totali dell'area riservata e segnalazioni (SOS-08).
@Injectable()
export class RepositoryRiepilogo {
  constructor(private readonly prisma: PrismaService) {}

  // Dichiarate e confermate, raggruppate per l'anno del pagamento (AC-07).
  async totaliPerAnno(utenteId: string): Promise<{ anno: number; totaleCentesimi: number }[]> {
    const righe = await this.prisma.$queryRaw<{ anno: number; totale: bigint }[]>`
      SELECT extract(year FROM d.pagata_il AT TIME ZONE 'Europe/Rome')::int AS anno, sum(d.importo_centesimi)::bigint AS totale
      FROM donazione d JOIN sostenitore s ON s.id = d.sostenitore_id
      WHERE s.utente_id = ${utenteId}::uuid AND d.stato IN ('dichiarata', 'confermata')
      GROUP BY 1 ORDER BY 1 DESC`;
    return righe.map((r) => ({ anno: r.anno, totaleCentesimi: Number(r.totale) }));
  }

  async segnala(utenteId: string, tipo: string, descrizione: string, donazioneId: string | null): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      const { id } = await tx.segnalazione.create({ data: { tipo, descrizione, tabella: donazioneId ? "donazione" : "utente", record_id: donazioneId ?? utenteId } });
      await registra(tx, utenteId, "segnalazione", id, "creazione", null, tipo);
    });
  }

  giaRichiesta(utenteId: string, tipo: string, descrizione: string): Promise<number> {
    return this.prisma.segnalazione.count({ where: { tipo, descrizione, record_id: utenteId, stato: "aperta" } });
  }

  // Chi riguarda ogni segnalazione: l'utente che l'ha scritta o il sostenitore della donazione.
  async segnalazioni(stato: StatoSegnalazione, pagina: number, dimensione: number) {
    const [totale, righe] = await this.prisma.$transaction([
      this.prisma.segnalazione.count({ where: { stato } }),
      this.prisma.segnalazione.findMany({ where: { stato }, orderBy: [{ creato_il: "desc" }, { id: "desc" }], skip: (pagina - 1) * dimensione, take: dimensione }),
    ]);
    const ids = (tabella: string) => righe.filter((r) => r.tabella === tabella && r.record_id).map((r) => r.record_id!);
    const [utenti, donazioni] = await Promise.all([
      this.prisma.utente.findMany({ where: { id: { in: ids("utente") } }, select: { id: true, nome: true, cognome: true, email: true } }),
      this.prisma.donazione.findMany({ where: { id: { in: ids("donazione") } }, select: { id: true, sostenitore: { select: { nome: true, cognome: true, email: true } } } }),
    ]);
    const persone = new Map([...utenti.map((u) => [u.id, u] as const), ...donazioni.map((d) => [d.id, d.sostenitore] as const)]);
    return { totale, righe: righe.map((r) => ({ ...r, persona: (r.record_id && persone.get(r.record_id)) || null })) };
  }

  chiudiSegnalazione(id: string, autoreId: string): Promise<boolean> {
    return this.prisma.$transaction(async (tx) => {
      const { count } = await tx.segnalazione.updateMany({ where: { id, stato: "aperta" }, data: { stato: "chiusa", chiusa_il: new Date() } });
      if (count) await registra(tx, autoreId, "segnalazione", id, "stato", "aperta", "chiusa");
      return count > 0;
    });
  }
}
