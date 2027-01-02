import { ConflictException, Injectable } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { fraIstanti } from "../../../comune/elenchi/periodo";
import { PrismaService } from "../../../comune/database/prisma.service";
import { prossimoCodice } from "../../../comune/database/codici";
import { registra, registraCambi } from "../../../comune/database/registro-modifiche";
import { comeModulo } from "../../famiglie/dati/repository-famiglie";
import { consensiEffettivi, moduloCorrente } from "../../famiglie/dominio/consensi";
import type { SituazioneRichiesta } from "../dominio/percorso";
import type { StatoRichiesta } from "../dominio/richieste";

const COMPLETA = {
  categoria: { select: { id: true, nome: true } },
  bambino: { select: { id: true, codice: true, nome: true, cognome: true, stato: true, famiglia_id: true } },
  famiglia: { select: { id: true, codice: true, genitore_tutore: true } },
} satisfies Prisma.RichiestaInclude;
export type RichiestaCompleta = Prisma.RichiestaGetPayload<{ include: typeof COMPLETA }>;

export interface FiltriRichieste {
  stato?: StatoRichiesta;
  categoriaId?: string;
  beneficiario?: string; // codice BAM- o FAM-
  dal?: string; // il giorno in cui è stata creata
  al?: string;
}

export interface DatiRichiesta {
  categoriaId: string;
  titolo: string;
  storia: string;
  costoCentesimi: number;
}

const MASSIMO_CANDIDATI = 10; // per tipo: se sono di più si scrive qualche lettera in più

@Injectable()
export class RepositoryRichieste {
  constructor(private readonly prisma: PrismaService) {}

  async elenca({ stato, categoriaId, beneficiario, dal, al }: FiltriRichieste, pagina: number, dimensione: number) {
    const where = { stato, categoria_id: categoriaId, creato_il: fraIstanti(dal, al), ...(beneficiario && { OR: [{ bambino: { codice: beneficiario } }, { famiglia: { codice: beneficiario } }] }) };
    const [totale, righe] = await this.prisma.$transaction([
      this.prisma.richiesta.count({ where }),
      this.prisma.richiesta.findMany({ where, include: COMPLETA, orderBy: [{ creato_il: "desc" }, { id: "desc" }], skip: (pagina - 1) * dimensione, take: dimensione }),
    ]);
    return { totale, righe };
  }

  trova(id: string): Promise<RichiestaCompleta | null> {
    return this.prisma.richiesta.findUnique({ where: { id }, include: COMPLETA });
  }

  trovaCategoria(id: string) {
    return this.prisma.categoria.findUnique({ where: { id }, select: { tipo: true } });
  }

  trovaBambino(id: string) {
    return this.prisma.bambino.findUnique({ where: { id }, select: { stato: true } });
  }

  async esisteFamiglia(id: string): Promise<boolean> {
    return (await this.prisma.famiglia.count({ where: { id } })) > 0;
  }

  // Ogni parola deve comparire nel nome, nel codice o nel villaggio. Cognome e genitore o tutore si cercano solo
  // con "riservati": altrimenti il volontario li scoprirebbe provando i nomi (Allegato B).
  cercaBambini(parole: string[], riservati: boolean) {
    const contiene = (contains: string) => ({ contains, mode: "insensitive" as const });
    return this.prisma.bambino.findMany({
      where: { stato: "attivo", AND: parole.map((p) => ({ OR: [{ nome: contiene(p) }, ...(riservati ? [{ cognome: contiene(p) }] : []), { codice: contiene(p) }, { villaggio: contiene(p) }] })) },
      select: { id: true, codice: true, nome: true, cognome: true, data_nascita: true, villaggio: true },
      orderBy: [{ nome: "asc" }, { id: "asc" }],
      take: MASSIMO_CANDIDATI,
    });
  }

  cercaFamiglie(parole: string[], riservati: boolean) {
    const contiene = (contains: string) => ({ contains, mode: "insensitive" as const });
    return this.prisma.famiglia.findMany({
      where: { AND: parole.map((p) => ({ OR: [...(riservati ? [{ genitore_tutore: contiene(p) }] : []), { codice: contiene(p) }, { villaggio: contiene(p) }] })) },
      select: { id: true, codice: true, genitore_tutore: true, villaggio: true },
      orderBy: [riservati ? { genitore_tutore: "asc" } : { codice: "asc" }, { id: "asc" }],
      take: MASSIMO_CANDIDATI,
    });
  }

  crea(dati: DatiRichiesta & { bambinoId?: string; famigliaId?: string }, autoreId: string): Promise<RichiestaCompleta> {
    return this.prisma.$transaction((tx) => creaBozza(tx, dati, autoreId));
  }

  // Chi ha creato una richiesta sta nel registro delle modifiche, scritto insieme alla richiesta.
  async createDa(ids: string[], utenteId: string): Promise<string[]> {
    const righe = await this.prisma.registroModifiche.findMany({ where: { tabella: "richiesta", campo: "creazione", record_id: { in: ids }, utente_id: utenteId }, select: { record_id: true } });
    return righe.map((r) => r.record_id);
  }

  // null se lo stato non è tra quelli ammessi: la condizione è nella scrittura, così un'approvazione o un pagamento nel frattempo non vengono scavalcati.
  aggiorna(id: string, dati: Partial<DatiRichiesta>, stati: StatoRichiesta[], autoreId: string): Promise<RichiestaCompleta | null> {
    return this.prisma.$transaction(async (tx) => {
      const prima = await tx.richiesta.findUnique({ where: { id } });
      const data = colonne(dati);
      const { count } = await tx.richiesta.updateMany({ where: { id, stato: { in: stati } }, data });
      if (!prima || count === 0) return null;
      await registraCambi(tx, autoreId, "richiesta", prima, data);
      return tx.richiesta.findUniqueOrThrow({ where: { id }, include: COMPLETA });
    });
  }

  // Il consenso alla pubblicazione è quello del modulo più recente della famiglia: una revoca vale subito.
  async consensoPubblicazione(famigliaId: string): Promise<boolean> {
    const moduli = await this.prisma.moduloConsenso.findMany({ where: { famiglia_id: famigliaId } });
    return consensiEffettivi(moduloCorrente(moduli.map(comeModulo))).pubblicazione;
  }

  async haModulo(famigliaId: string): Promise<boolean> {
    return (await this.prisma.moduloConsenso.count({ where: { famiglia_id: famigliaId } })) > 0;
  }

  // null se non è più una bozza o se il bambino è appena uscito dal programma. Prima si cambia lo stato, poi si prende il numero: due approvazioni insieme danno un codice solo.
  approva(id: string, autoreId: string): Promise<RichiestaCompleta | null> {
    return this.prisma.$transaction(async (tx) => {
      // Blocca la riga del bambino: un'uscita nello stesso momento aspetta, e poi chiude anche questa richiesta.
      const [bambino] = await tx.$queryRaw<{ stato: string }[]>`SELECT b.stato::text AS stato FROM bambino b JOIN richiesta r ON r.bambino_id = b.id WHERE r.id = ${id}::uuid FOR SHARE OF b`;
      if (bambino && bambino.stato !== "attivo") return null;
      // Un bambino ha un solo padrino (FR-ADO-01): chi pagasse avrebbe solo un credito.
      const giaAdottato = await tx.richiesta.count({ where: { id, categoria: { adozione: true }, bambino: { adozioni: { some: { stato: "attiva" } } } } });
      if (giaAdottato) throw new ConflictException("Il bambino ha già un padrino: la richiesta di adozione non si può approvare.");
      const { count } = await tx.richiesta.updateMany({ where: { id, stato: "bozza", storia: { not: "" } }, data: { stato: "aperta", approvata_il: new Date(), nota_rimando: null } });
      if (count === 0) return null;
      const codice = await prossimoCodice(tx, "RIC");
      const approvata = await tx.richiesta.update({ where: { id }, data: { codice }, include: COMPLETA });
      await registra(tx, autoreId, "richiesta", id, "stato", "bozza", "aperta");
      await registra(tx, autoreId, "richiesta", id, "codice", null, codice);
      return approvata;
    });
  }

  // Le bozze che aspettano l'amministratore, dalla più vecchia: quelle rimandate al volontario no.
  async daApprovare(quante: number) {
    const where = { stato: "bozza" as const, nota_rimando: null };
    const [totale, righe] = await this.prisma.$transaction([
      this.prisma.richiesta.count({ where }),
      this.prisma.richiesta.findMany({ where, select: { creato_il: true, categoria: { select: { nome: true } } }, orderBy: [{ creato_il: "asc" }, { id: "asc" }], take: quante }),
    ]);
    return { totale, righe };
  }

  // Tutto ciò che è successo intorno a una richiesta, per dire a che punto è.
  async situazione(id: string): Promise<SituazioneRichiesta | null> {
    const r = await this.prisma.richiesta.findUnique({
      where: { id },
      include: {
        quote: { where: { donazione: { stato: { not: "annullata" } } }, select: { donazione: { select: { stato: true, confermata_il: true } } } },
        credito_usato: { select: { donazione: { select: { stato: true, confermata_il: true } } } },
        intervento: { select: { id: true, rendicontato_il: true, prove: { select: { contenuti: { where: { nascosto: false }, select: { id: true }, take: 1 } } } } },
        adozione: { select: { inizio: true, creato_il: true, bambino: { select: { codice: true, contenuti: { where: { prova_id: null, nascosto: false }, orderBy: { creato_il: "desc" }, take: 1, select: { creato_il: true } } } } } },
      },
    });
    if (!r) return null;
    const notizia = r.adozione?.bambino.contenuti[0]?.creato_il ?? null;
    return {
      stato: r.stato,
      creata: r.creato_il,
      daCompletare: r.nota_rimando !== null || r.storia === "",
      approvata: r.approvata_il,
      sostenuta: r.sostenuta_il,
      donazioni: [...r.quote.map((q) => q.donazione), ...(r.credito_usato ? [r.credito_usato.donazione] : [])].flatMap((d) => (d.stato === "annullata" ? [] : [{ stato: d.stato, confermata: d.confermata_il }])),
      intervento: r.intervento && { id: r.intervento.id, rendicontato: r.intervento.rendicontato_il, prove: r.intervento.prove.length, fatte: r.intervento.prove.filter((p) => p.contenuti.length > 0).length },
      // Conta solo ciò che è arrivato dopo l'inizio del sostegno: le foto di prima il padrino le ha già viste.
      adozione: r.adozione && { bambino: r.adozione.bambino.codice, inizio: r.adozione.inizio, ultimaNotizia: notizia && notizia > r.adozione.creato_il ? notizia : null },
    };
  }

  amministratori() {
    return this.prisma.utente.findMany({ where: { stato: "attivo", ruoli: { some: { ruolo: "amministratore" } } }, select: { id: true, nome: true, email: true } });
  }

  // Con una nota la bozza torna al volontario; con null torna all'amministratore, corretta. null se non è più una bozza.
  segnaRimando(id: string, nota: string | null, autoreId: string): Promise<RichiestaCompleta | null> {
    return this.prisma.$transaction(async (tx) => {
      const prima = await tx.richiesta.findUnique({ where: { id } });
      const data = { nota_rimando: nota };
      const { count } = await tx.richiesta.updateMany({ where: { id, stato: "bozza" }, data });
      if (!prima || count === 0) return null;
      await registraCambi(tx, autoreId, "richiesta", prima, data);
      return tx.richiesta.findUniqueOrThrow({ where: { id }, include: COMPLETA });
    });
  }

  // Le foto pubbliche e non nascoste del beneficiario; "posizione" è quella in vetrina, null se non scelta.
  async fotoPubblicabili(richiesta: RichiestaCompleta): Promise<{ id: string; posizione: number | null }[]> {
    const righe = await this.prisma.contenuto.findMany({
      where: {
        tipo: "foto",
        visibilita: "pubblica",
        nascosto: false,
        percorso_file: { not: null },
        ...(richiesta.bambino ? { bambino_id: richiesta.bambino.id } : { famiglia_id: richiesta.famiglia!.id }),
      },
      select: { id: true, in_vetrina: { where: { richiesta_id: richiesta.id }, select: { ordine: true } } },
      orderBy: [{ ordine: "asc" }, { creato_il: "asc" }, { id: "asc" }],
    });
    return righe.map((r) => ({ id: r.id, posizione: r.in_vetrina[0]?.ordine ?? null }));
  }

  // Sostituisce le foto scelte: la prima è la copertina. false se lo stato non è tra quelli ammessi.
  salvaFoto(id: string, contenutoIds: string[], stati: StatoRichiesta[], autoreId: string): Promise<boolean> {
    return this.prisma.$transaction(async (tx) => {
      // La scrittura sulla richiesta la blocca fino alla fine: due salvataggi insieme, o un'approvazione, si mettono in fila.
      const { count } = await tx.richiesta.updateMany({ where: { id, stato: { in: stati } }, data: { aggiornato_il: new Date() } });
      if (count === 0) return false;
      const prima = await tx.fotoRichiesta.findMany({ where: { richiesta_id: id }, orderBy: { ordine: "asc" }, select: { contenuto_id: true } });
      const elenco = (ids: string[]) => ids.join(", ") || null;
      const vecchie = elenco(prima.map((f) => f.contenuto_id));
      if (vecchie === elenco(contenutoIds)) return true;
      await tx.fotoRichiesta.deleteMany({ where: { richiesta_id: id } });
      await tx.fotoRichiesta.createMany({ data: contenutoIds.map((contenuto_id, i) => ({ richiesta_id: id, contenuto_id, ordine: i + 1 })) });
      await registra(tx, autoreId, "richiesta", id, "foto", vecchie, elenco(contenutoIds));
      return true;
    });
  }

  // false se non è una bozza. Le foto collegate restano nella scheda del beneficiario: si toglie solo il collegamento.
  eliminaBozza(id: string, titolo: string, autoreId: string): Promise<boolean> {
    return this.prisma.$transaction(async (tx) => {
      await tx.fotoRichiesta.deleteMany({ where: { richiesta: { id, stato: "bozza" } } });
      const { count } = await tx.richiesta.deleteMany({ where: { id, stato: "bozza" } });
      if (count === 0) return false;
      await registra(tx, autoreId, "richiesta", id, "eliminazione", titolo, null);
      return true;
    });
  }
}

export async function creaBozza(tx: Prisma.TransactionClient, dati: DatiRichiesta & { bambinoId?: string; famigliaId?: string }, autoreId: string): Promise<RichiestaCompleta> {
  const riga = await tx.richiesta.create({
    data: {
      categoria_id: dati.categoriaId,
      bambino_id: dati.bambinoId,
      famiglia_id: dati.famigliaId,
      titolo: dati.titolo,
      storia: dati.storia,
      costo_centesimi: dati.costoCentesimi,
    },
    include: COMPLETA,
  });
  await registra(tx, autoreId, "richiesta", riga.id, "creazione", null, riga.titolo);
  return riga;
}

const colonne = (dati: Partial<DatiRichiesta>) => ({ categoria_id: dati.categoriaId, titolo: dati.titolo, storia: dati.storia, costo_centesimi: dati.costoCentesimi });
