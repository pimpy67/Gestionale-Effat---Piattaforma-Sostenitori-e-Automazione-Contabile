import { Injectable, Logger } from "@nestjs/common";
import type { Prisma } from "@prisma/client";
import { ArchivioFile } from "../../comune/archivio/archivio-file";
import { CodaLavori } from "../../comune/coda/coda-lavori";
import { PrismaService } from "../../comune/database/prisma.service";
import { Orologio } from "../../comune/orologio/orologio";

const OGNI_NOTTE = "30 3 * * *"; // ora italiana
const MESI_OSPITI = 6;
const MESI_LOG = 12;
const ANNI_BAMBINI = 10;
export const ANONIMO = "Anonimo";

// Il giorno di calendario di qualche mese fa; se quel mese è più corto, il suo ultimo giorno.
export function mesiFa(adesso: Date, mesi: number): Date {
  const data = new Date(adesso);
  data.setUTCDate(1);
  data.setUTCMonth(data.getUTCMonth() - mesi);
  const ultimo = new Date(Date.UTC(data.getUTCFullYear(), data.getUTCMonth() + 1, 0)).getUTCDate();
  data.setUTCDate(Math.min(adesso.getUTCDate(), ultimo));
  return data;
}

// Conservazione dei dati (NFR-09): ogni notte si cancella quello che non si può più tenere.
// Le donazioni e i dati fiscali non si toccano: i 10 anni sono il minimo di legge.
@Injectable()
export class PuliziaDati {
  private readonly logger = new Logger("Pulizia");

  constructor(
    private readonly coda: CodaLavori,
    private readonly prisma: PrismaService,
    private readonly archivio: ArchivioFile,
    private readonly orologio: Orologio,
  ) {}

  async avvia(): Promise<void> {
    await this.coda.pianifica("pulizia-dati", OGNI_NOTTE, async () => void (await this.pulisci()));
  }

  async pulisci() {
    const adesso = this.orologio.adesso();
    const dieciAnniFa = mesiFa(adesso, ANNI_BAMBINI * 12);
    const fatto = { ospiti: await this.ospiti(mesiFa(adesso, MESI_OSPITI)), accessi: await this.accessi(mesiFa(adesso, MESI_LOG)), bambini: await this.bambini(dieciAnniFa), famiglie: await this.famiglie(dieciAnniFa) };
    if (Object.values(fatto).some((n) => n > 0)) this.logger.log(`Ospiti cancellati: ${fatto.ospiti}. Accessi vecchi cancellati: ${fatto.accessi}. Bambini resi anonimi: ${fatto.bambini}. Famiglie rese anonime: ${fatto.famiglie}.`);
    return fatto;
  }

  // Ospiti mai registrati: i 6 mesi partono dall'ultima volta che hanno chiesto di entrare.
  private ospiti(prima: Date): Promise<number> {
    return this.prisma.$transaction(async (tx) => {
      const trovati = await tx.ospite.findMany({ where: { utente_id: null, OR: [{ informativa_letta_il: { lt: prima } }, { informativa_letta_il: null }], scade_il: { lt: prima } }, select: { id: true } });
      const dove = { ospite_id: { in: trovati.map((o) => o.id) } };
      if (trovati.length === 0) return 0;
      await tx.consenso.deleteMany({ where: dove });
      await tx.carrello.deleteMany({ where: dove });
      await tx.preferito.deleteMany({ where: dove });
      await tx.emailInviata.deleteMany({ where: dove });
      await tx.sessione.deleteMany({ where: dove });
      await tx.tokenMonouso.deleteMany({ where: dove });
      await tx.registroModifiche.updateMany({ where: dove, data: { ospite_id: null } }); // resta che la foto è stata aperta, non da chi
      return (await tx.ospite.deleteMany({ where: { id: dove.ospite_id } })).count;
    });
  }

  // Sessioni e link monouso scaduti: servono solo a ricostruire gli accessi, come i log tecnici.
  private async accessi(prima: Date): Promise<number> {
    const dove = { scade_il: { lt: prima } };
    const [sessioni, link] = await this.prisma.$transaction([this.prisma.sessione.deleteMany({ where: dove }), this.prisma.tokenMonouso.deleteMany({ where: dove })]);
    return sessioni.count + link.count;
  }

  // Bambini usciti dal programma: via tutto quello che li fa riconoscere. Restano il codice e gli aiuti, per i conti.
  private async bambini(prima: Date): Promise<number> {
    const trovati = await this.prisma.bambino.findMany({ where: { stato: "uscito", uscito_il: { lt: prima }, nome: { not: ANONIMO } }, select: { id: true, data_nascita: true } });
    for (const { id, data_nascita } of trovati) {
      const contenuti = await this.prisma.contenuto.findMany({ where: { bambino_id: id }, select: { id: true, percorso_file: true } });
      // Prima i file: se il lavoro si ferma a metà il bambino non è ancora anonimo e la notte dopo si ricomincia.
      for (const { percorso_file } of contenuti) if (percorso_file) await this.archivio.elimina(percorso_file);
      await this.prisma.$transaction(async (tx) => {
        await this.togliContenuti(tx, contenuti.map((c) => c.id));
        await tx.datoSanitario.deleteMany({ where: { bambino_id: id } });
        const richieste = await this.svuotaRichieste(tx, { bambino_id: id });
        await tx.registroModifiche.updateMany({ where: { record_id: { in: [id, ...richieste] } }, data: { valore_precedente: null, valore_nuovo: null } });
        await tx.bambino.update({
          where: { id },
          data: { nome: ANONIMO, cognome: null, data_nascita: new Date(Date.UTC(data_nascita.getUTCFullYear(), 0, 1)), villaggio: "-", scuola: null, classe: null, storia: null, motivo_uscita: null },
        });
      });
    }
    return trovati.length;
  }

  // Famiglie senza più figli nel programma: 10 anni dall'uscita dell'ultimo e dall'ultimo aiuto, senza richieste in corso.
  // Via tutore, villaggio e modulo di consenso.
  // Anche le foto e le storie della famiglia, perché mostrano i bambini. Restano codice, distretto e aiuti.
  private async famiglie(prima: Date): Promise<number> {
    const trovate = await this.prisma.famiglia.findMany({
      where: {
        genitore_tutore: { not: ANONIMO },
        bambini: { some: {}, every: { stato: "uscito", uscito_il: { lt: prima } } },
        interventi: { none: { OR: [{ creato_il: { gte: prima } }, { rendicontato_il: { gte: prima } }] } },
        richieste: { none: { stato: { in: ["aperta", "sostenuta"] } } },
      },
      select: { id: true, moduli_consenso: { select: { id: true, percorso_file: true } }, contenuti: { select: { id: true, percorso_file: true } } },
    });
    for (const { id, moduli_consenso, contenuti } of trovate) {
      for (const { percorso_file } of [...moduli_consenso, ...contenuti]) if (percorso_file) await this.archivio.elimina(percorso_file); // prima i file, come per i bambini
      await this.prisma.$transaction(async (tx) => {
        await this.togliContenuti(tx, contenuti.map((c) => c.id));
        await tx.moduloConsenso.deleteMany({ where: { famiglia_id: id } });
        const richieste = await this.svuotaRichieste(tx, { famiglia_id: id });
        await tx.registroModifiche.updateMany({ where: { record_id: { in: [id, ...richieste] } }, data: { valore_precedente: null, valore_nuovo: null } });
        await tx.famiglia.update({ where: { id }, data: { genitore_tutore: ANONIMO, villaggio: "-" } });
      });
    }
    return trovate.length;
  }

  private async togliContenuti(tx: Prisma.TransactionClient, ids: string[]): Promise<void> {
    await tx.fotoRichiesta.deleteMany({ where: { contenuto_id: { in: ids } } });
    await tx.contenuto.deleteMany({ where: { id: { in: ids } } });
  }

  // Nel titolo c'è spesso il nome: resta solo il tipo di aiuto.
  private async svuotaRichieste(tx: Prisma.TransactionClient, dove: Prisma.RichiestaWhereInput): Promise<string[]> {
    const richieste = await tx.richiesta.findMany({ where: dove, select: { id: true, categoria: { select: { nome: true } } } });
    for (const r of richieste) await tx.richiesta.update({ where: { id: r.id }, data: { titolo: r.categoria.nome, storia: "" } });
    return richieste.map((r) => r.id);
  }
}
