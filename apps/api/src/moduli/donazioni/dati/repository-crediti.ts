import { Injectable } from "@nestjs/common";
import type { Prisma, StatoCredito } from "@prisma/client";
import { PrismaService } from "../../../comune/database/prisma.service";
import { registra } from "../../../comune/database/registro-modifiche";
import { IN_VETRINA } from "../../richieste/dati/repository-vetrina";
import { CAPITOLO_CASA_FAMIGLIA, capitolo, sostieni } from "./sostegno";

const DETTAGLI = {
  categoria: { select: { id: true, nome: true } },
  richiesta_utilizzo: { select: { codice: true } },
  donazione: { select: { id: true, sostenitore_id: true, sostenitore: { select: { nome: true, cognome: true, ragione_sociale: true, email: true, utente_id: true } } } },
} satisfies Prisma.CreditoSolidaleInclude;
export type Credito = Prisma.CreditoSolidaleGetPayload<{ include: typeof DETTAGLI }>;

@Injectable()
export class RepositoryCrediti {
  constructor(private readonly prisma: PrismaService) {}

  diUtente(utenteId: string): Promise<Credito[]> {
    return this.prisma.creditoSolidale.findMany({ where: { donazione: { sostenitore: { utente_id: utenteId } } }, include: DETTAGLI, orderBy: [{ stato: "asc" }, { scade_il: "asc" }] });
  }

  async elenca(stato: StatoCredito | undefined, pagina: number, dimensione: number) {
    const [totale, righe] = await this.prisma.$transaction([
      this.prisma.creditoSolidale.count({ where: { stato } }),
      this.prisma.creditoSolidale.findMany({ where: { stato }, include: DETTAGLI, orderBy: [{ scade_il: "asc" }, { id: "asc" }], skip: (pagina - 1) * dimensione, take: dimensione }),
    ]);
    return { totale, righe };
  }

  trova(id: string): Promise<Credito | null> {
    return this.prisma.creditoSolidale.findUnique({ where: { id }, include: DETTAGLI });
  }

  attivi(): Promise<Credito[]> {
    return this.prisma.creditoSolidale.findMany({ where: { stato: "attivo" }, include: DETTAGLI, orderBy: { creato_il: "asc" } });
  }

  // Stessa tipologia e stesso importo (FR-CAR-02), come si vedono in vetrina.
  compatibili(credito: { categoria_id: string; importo_centesimi: number }) {
    return this.prisma.richiesta.findMany({
      where: { stato: "aperta", categoria_id: credito.categoria_id, costo_centesimi: credito.importo_centesimi },
      include: IN_VETRINA,
      orderBy: { approvata_il: "desc" },
      take: 20,
    });
  }

  // La donazione passa alla nuova richiesta senza un altro pagamento (SOS-06 AC-02).
  usa(credito: Credito, codice: string, utenteId: string, adesso: Date): Promise<"usato" | "non_attivo" | "non_compatibile" | "gia_sostenuta" | "non_trovata"> {
    return this.prisma
      .$transaction(async (tx) => {
        const richiesta = await tx.richiesta.findFirst({ where: { codice, stato: { not: "bozza" } } });
        if (!richiesta) return "non_trovata" as const;
        if (richiesta.categoria_id !== credito.categoria_id || richiesta.costo_centesimi !== credito.importo_centesimi) return "non_compatibile" as const;
        const { count } = await tx.creditoSolidale.updateMany({ where: { id: credito.id, stato: "attivo", scade_il: { gt: adesso } }, data: { stato: "usato", usato_il: adesso, richiesta_utilizzo_id: richiesta.id } });
        if (count === 0) return "non_attivo" as const;
        const sostegno = await sostieni(tx, richiesta.id, credito.donazione.sostenitore_id, adesso);
        if (!sostegno) throw new GiaSostenuta(); // annulla anche l'uso del credito
        const quota = await quotaDelCredito(tx, credito);
        await tx.quotaDonazione.update({ where: { id: quota }, data: { richiesta_id: richiesta.id, ...sostegno } });
        await registra(tx, utenteId, "credito_solidale", credito.id, "stato", "attivo", `usato: ${codice}`);
        return "usato" as const;
      })
      .catch((errore: unknown) => {
        if (errore instanceof GiaSostenuta) return "gia_sostenuta" as const;
        throw errore;
      });
  }

  // Dopo un mese il credito va al sostentamento della casa famiglia (FR-CAR-03, FR-INT-07). false se è stato appena usato.
  scadi(credito: Credito, adesso: Date): Promise<boolean> {
    return this.prisma.$transaction(async (tx) => {
      const { count } = await tx.creditoSolidale.updateMany({ where: { id: credito.id, stato: "attivo", scade_il: { lte: adesso } }, data: { stato: "scaduto" } });
      if (count === 0) return false;
      await tx.quotaDonazione.update({ where: { id: await quotaDelCredito(tx, credito) }, data: { capitolo_id: await capitolo(tx, CAPITOLO_CASA_FAMIGLIA) } });
      return true;
    });
  }

  async segnaAvviso(credito: Credito, adesso: Date): Promise<boolean> {
    return (await this.prisma.creditoSolidale.updateMany({ where: { id: credito.id, stato: "attivo", ultimo_avviso_il: credito.ultimo_avviso_il }, data: { ultimo_avviso_il: adesso } })).count > 0;
  }
}

class GiaSostenuta extends Error {}

// La quota rimasta senza destinazione quando la richiesta è stata persa.
async function quotaDelCredito(tx: Prisma.TransactionClient, credito: Credito): Promise<string> {
  const senzaDestinazione = { richiesta_id: null, intervento_id: null, annualita_adozione_id: null, categoria_id: null };
  return (await tx.quotaDonazione.findFirstOrThrow({ where: { donazione_id: credito.donazione_id, importo_centesimi: credito.importo_centesimi, ...senzaDestinazione }, orderBy: { id: "asc" }, select: { id: true } })).id;
}
