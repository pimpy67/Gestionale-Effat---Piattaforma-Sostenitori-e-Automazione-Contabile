import { Injectable } from "@nestjs/common";
import type { Prisma, StatoAdozione } from "@prisma/client";
import { fraDate } from "../../../comune/elenchi/periodo";
import { PrismaService } from "../../../comune/database/prisma.service";
import { registra } from "../../../comune/database/registro-modifiche";

const DETTAGLI = {
  annualita: { orderBy: { anno: "asc" } },
  bambino: { include: { famiglia: { select: { distretto: true, moduli_consenso: true } } } },
  sostenitore: { select: { nome: true, cognome: true, ragione_sociale: true, email: true, utente_id: true } },
} satisfies Prisma.AdozioneInclude;
export type AdozioneCompleta = Prisma.AdozioneGetPayload<{ include: typeof DETTAGLI }>;

const INTERVENTO = {
  categoria: { select: { nome: true } },
  richiesta: { select: { codice: true, titolo: true } },
  bambino: { select: { nome: true } },
} satisfies Prisma.InterventoInclude;

export interface FiltriAdozioni {
  dal?: string; // il giorno di inizio
  al?: string;
  stato?: StatoAdozione;
  nonRinnovate?: boolean;
}

@Injectable()
export class RepositoryAdozioni {
  constructor(private readonly prisma: PrismaService) {}

  async elenca(filtri: FiltriAdozioni, pagina: number, dimensione: number) {
    const inizio = fraDate(filtri.dal, filtri.al);
    const where: Prisma.AdozioneWhereInput = filtri.nonRinnovate ? { inizio, stato: "attiva", annualita: { some: { stato: "non_rinnovata" } } } : { inizio, stato: filtri.stato };
    const [totale, righe] = await this.prisma.$transaction([
      this.prisma.adozione.count({ where }),
      this.prisma.adozione.findMany({ where, include: DETTAGLI, orderBy: [{ stato: "asc" }, { inizio: "desc" }, { id: "desc" }], skip: (pagina - 1) * dimensione, take: dimensione }),
    ]);
    return { totale, righe };
  }

  trova(id: string): Promise<AdozioneCompleta | null> {
    return this.prisma.adozione.findUnique({ where: { id }, include: DETTAGLI });
  }

  diUtente(utenteId: string): Promise<AdozioneCompleta[]> {
    return this.prisma.adozione.findMany({ where: { sostenitore: { utente_id: utenteId } }, include: DETTAGLI, orderBy: [{ stato: "asc" }, { inizio: "desc" }] });
  }

  async padrinoStorico(utenteId: string): Promise<boolean> {
    return (await this.prisma.sostenitore.count({ where: { utente_id: utenteId, padrino_storico: true } })) > 0;
  }

  // Gli interventi finanziati da questa persona, senza gli altri finanziatori (FR-VIS-01).
  interventiDi(utenteId: string) {
    return this.prisma.intervento.findMany({
      where: { quote: { some: { donazione: { stato: { in: ["dichiarata", "confermata"] }, sostenitore: { utente_id: utenteId } } } } },
      include: INTERVENTO,
      orderBy: { creato_il: "desc" },
    });
  }

  // Donazioni per una voce fissa che aspettano la consegna (SOS-07 AC-08).
  inAttesaDi(utenteId: string) {
    return this.prisma.quotaDonazione.findMany({
      where: { categoria: { tipo: "voce_fissa" }, intervento_id: null, donazione: { stato: { in: ["dichiarata", "confermata"] }, sostenitore: { utente_id: utenteId } } },
      select: { id: true, importo_centesimi: true, categoria: { select: { nome: true } }, donazione: { select: { pagata_il: true } } },
      orderBy: [{ donazione: { pagata_il: "desc" } }, { id: "desc" }],
    });
  }

  // Il bambino torna disponibile per una nuova richiesta (AMM-03). false se era già chiusa.
  chiudi(id: string, fine: Date, motivo: string, autoreId: string): Promise<boolean> {
    return this.prisma.$transaction(async (tx) => {
      const { count } = await tx.adozione.updateMany({ where: { id, stato: "attiva" }, data: { stato: "chiusa", fine, motivo_chiusura: motivo } });
      if (count === 0) return false;
      await tx.annualitaAdozione.updateMany({ where: { adozione_id: id, stato: "in_attesa" }, data: { stato: "non_rinnovata" } });
      await registra(tx, autoreId, "adozione", id, "stato", "attiva", "chiusa");
      await registra(tx, autoreId, "adozione", id, "motivo_chiusura", null, motivo);
      return true;
    });
  }

  // Le adozioni attive cominciate prima dell'anno da rinnovare.
  attivePrimaDel(anno: number): Promise<AdozioneCompleta[]> {
    return this.prisma.adozione.findMany({ where: { stato: "attiva", inizio: { lt: new Date(Date.UTC(anno, 0, 1)) } }, include: DETTAGLI, orderBy: { id: "asc" } });
  }

  // L'annualità da pagare: se manca nasce "in attesa".
  async apriAnnualita(adozione: AdozioneCompleta, anno: number) {
    return this.prisma.annualitaAdozione.upsert({
      where: { adozione_id_anno: { adozione_id: adozione.id, anno } },
      create: { adozione_id: adozione.id, anno, importo_centesimi: adozione.importo_annuale_centesimi },
      update: {},
    });
  }

  async segnaPromemoria(annualitaId: string, inviati: number, quale: number): Promise<boolean> {
    return (await this.prisma.annualitaAdozione.updateMany({ where: { id: annualitaId, stato: "in_attesa", promemoria_inviati: inviati }, data: { promemoria_inviati: quale } })).count > 0;
  }

  async segnaNonRinnovate(finoAllAnno: number): Promise<number> {
    return (await this.prisma.annualitaAdozione.updateMany({ where: { stato: "in_attesa", anno: { lte: finoAllAnno }, adozione: { stato: "attiva" } }, data: { stato: "non_rinnovata" } })).count;
  }
}
