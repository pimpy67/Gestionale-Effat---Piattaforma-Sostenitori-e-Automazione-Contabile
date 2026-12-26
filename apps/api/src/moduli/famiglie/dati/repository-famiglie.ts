import { Injectable } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { PrismaService } from "../../../comune/database/prisma.service";
import { ModuloConsenso, Scopo } from "../dominio/consensi";

const CON_MODULI = { moduli_consenso: true } satisfies Prisma.FamigliaInclude;
export type FamigliaConModuli = Prisma.FamigliaGetPayload<{ include: typeof CON_MODULI }>;

// Le sequenze di codice sono nel database (schema iniziale): così i numeri non si riusano mai (FR-COD-01).
function codice(prefisso: "FAM" | "BAM", numero: bigint): string {
  return `${prefisso}-${numero.toString().padStart(4, "0")}`;
}

// Registro delle modifiche (cap. 13): chi, quando, quale campo, prima e dopo. Stessa transazione della scrittura.
export async function registra(
  tx: Prisma.TransactionClient,
  autoreId: string,
  tabella: string,
  recordId: string,
  campo: string,
  prima: string | null,
  dopo: string | null,
): Promise<void> {
  await tx.registroModifiche.create({
    data: { utente_id: autoreId, tabella, record_id: recordId, campo, valore_precedente: prima, valore_nuovo: dopo },
  });
}

const comeTesto = (valore: unknown): string | null =>
  valore === null || valore === undefined ? null : valore instanceof Date ? valore.toISOString().slice(0, 10) : String(valore);

// Una riga di registro per ogni campo che cambia davvero (FR-IMP-01). undefined = campo non inviato.
async function registraCambi(tx: Prisma.TransactionClient, autoreId: string, tabella: string, riga: { id: string }, nuovi: Record<string, unknown>): Promise<void> {
  for (const [campo, valore] of Object.entries(nuovi)) {
    const prima = comeTesto((riga as Record<string, unknown>)[campo]);
    const dopo = comeTesto(valore);
    if (valore !== undefined && prima !== dopo) await registra(tx, autoreId, tabella, riga.id, campo, prima, dopo);
  }
}

// Converte le colonne del database nel modello di dominio.
export function comeModulo(riga: FamigliaConModuli["moduli_consenso"][number]): ModuloConsenso {
  const scopi = {
    padrino: riga.consenso_padrino,
    pubblicazione: riga.consenso_pubblicazione,
    compleanno: riga.consenso_compleanno,
    salute: riga.consenso_salute,
  };
  const revocati = {
    padrino: riga.revoca_padrino_il,
    pubblicazione: riga.revoca_pubblicazione_il,
    compleanno: riga.revoca_compleanno_il,
    salute: riga.revoca_salute_il,
  } satisfies Record<Scopo, Date | null>;
  return { firmatoIl: riga.firmato_il, scopi, revocatiIl: revocati };
}

export interface DatiFamiglia {
  genitoreTutore: string;
  villaggio: string;
  distretto: string;
}

export interface DatiBambino {
  nome: string;
  cognome?: string;
  dataNascita: Date;
  villaggio: string;
  scuola?: string;
  classe?: string;
  storia?: string;
}

// Nelle modifiche: undefined lascia il campo com'è, null svuota un dato facoltativo.
export type ModificheBambino = Partial<Pick<DatiBambino, "nome" | "dataNascita" | "villaggio">> & {
  [campo in "cognome" | "scuola" | "classe" | "storia"]?: string | null;
};

export interface DatiModulo {
  firmatoIl: Date;
  raccoltoDa: string;
  percorsoFile: string;
  scopi: Record<Scopo, boolean>;
}

@Injectable()
export class RepositoryFamiglie {
  constructor(private readonly prisma: PrismaService) {}

  async creaFamiglia(dati: DatiFamiglia, autoreId: string) {
    return this.prisma.$transaction(async (tx) => {
      const [{ n }] = await tx.$queryRaw<{ n: bigint }[]>`SELECT nextval('seq_codice_famiglia') AS n`;
      const famiglia = await tx.famiglia.create({
        data: {
          codice: codice("FAM", n),
          genitore_tutore: dati.genitoreTutore,
          villaggio: dati.villaggio,
          distretto: dati.distretto,
        },
        include: CON_MODULI,
      });
      await registra(tx, autoreId, "famiglia", famiglia.id, "creazione", null, famiglia.codice);
      return famiglia;
    });
  }

  elenco() {
    return this.prisma.famiglia.findMany({ include: CON_MODULI, orderBy: { creato_il: "desc" } });
  }

  dettaglio(id: string) {
    return this.prisma.famiglia.findUnique({ where: { id }, include: { ...CON_MODULI, bambini: { orderBy: { creato_il: "asc" } } } });
  }

  // null se la famiglia non esiste.
  aggiornaFamiglia(id: string, dati: Partial<DatiFamiglia>, autoreId: string) {
    return this.prisma.$transaction(async (tx) => {
      const prima = await tx.famiglia.findUnique({ where: { id } });
      if (!prima) return null;
      const data = { genitore_tutore: dati.genitoreTutore, villaggio: dati.villaggio, distretto: dati.distretto };
      await registraCambi(tx, autoreId, "famiglia", prima, data);
      return tx.famiglia.update({ where: { id }, data });
    });
  }

  // null se il bambino non esiste.
  aggiornaBambino(id: string, dati: ModificheBambino, autoreId: string) {
    return this.prisma.$transaction(async (tx) => {
      const prima = await tx.bambino.findUnique({ where: { id } });
      if (!prima) return null;
      const data = {
        nome: dati.nome,
        cognome: dati.cognome,
        data_nascita: dati.dataNascita,
        villaggio: dati.villaggio,
        scuola: dati.scuola,
        classe: dati.classe,
        storia: dati.storia,
      };
      await registraCambi(tx, autoreId, "bambino", prima, data);
      return tx.bambino.update({ where: { id }, data });
    });
  }

  trovaBambino(id: string) {
    return this.prisma.bambino.findUnique({ where: { id } });
  }

  // null se il bambino è già uscito: la condizione è nella scrittura, così due invii insieme non si sovrascrivono.
  esciDalProgramma(id: string, uscitoIl: Date, motivo: string, autoreId: string) {
    return this.prisma.$transaction(async (tx) => {
      const prima = await tx.bambino.findUnique({ where: { id } });
      const data = { stato: "uscito", uscito_il: uscitoIl, motivo_uscita: motivo } as const;
      const { count } = await tx.bambino.updateMany({ where: { id, stato: "attivo" }, data });
      if (!prima || count === 0) return null;
      await registraCambi(tx, autoreId, "bambino", prima, data);
      return tx.bambino.findUniqueOrThrow({ where: { id } });
    });
  }

  // Il codice BAM si assegna alla conferma della scheda, una volta sola (FR-COD-01).
  async confermaBambino(bambinoId: string, autoreId: string) {
    return this.prisma.$transaction(async (tx) => {
      const bambino = await tx.bambino.findUnique({ where: { id: bambinoId } });
      if (!bambino || bambino.codice !== null) return bambino;
      const [{ n }] = await tx.$queryRaw<{ n: bigint }[]>`SELECT nextval('seq_codice_bambino') AS n`;
      const confermato = await tx.bambino.update({ where: { id: bambinoId }, data: { codice: codice("BAM", n) } });
      await registra(tx, autoreId, "bambino", bambinoId, "codice", null, confermato.codice);
      return confermato;
    });
  }

  // Anche i bambini usciti dal programma: restano in archivio, quindi possono essere doppioni.
  natiIl(dataNascita: Date) {
    return this.prisma.bambino.findMany({
      where: { data_nascita: dataNascita },
      select: { nome: true, cognome: true, codice: true, famiglia: { select: { codice: true, genitore_tutore: true } } },
      orderBy: { creato_il: "asc" },
    });
  }

  aggiungiBambino(famigliaId: string, dati: DatiBambino, autoreId: string) {
    return this.prisma.$transaction(async (tx) => {
      const bambino = await tx.bambino.create({
        data: {
          famiglia_id: famigliaId,
          nome: dati.nome,
          cognome: dati.cognome,
          data_nascita: dati.dataNascita,
          villaggio: dati.villaggio,
          scuola: dati.scuola,
          classe: dati.classe,
          storia: dati.storia,
        },
      });
      await registra(tx, autoreId, "bambino", bambino.id, "creazione", null, null);
      return bambino;
    });
  }

  registraModulo(famigliaId: string, dati: DatiModulo, autoreId: string) {
    return this.prisma.$transaction(async (tx) => {
      const modulo = await tx.moduloConsenso.create({
        data: {
          famiglia_id: famigliaId,
          firmato_il: dati.firmatoIl,
          raccolto_da: dati.raccoltoDa,
          percorso_file: dati.percorsoFile,
          consenso_padrino: dati.scopi.padrino,
          consenso_pubblicazione: dati.scopi.pubblicazione,
          consenso_compleanno: dati.scopi.compleanno,
          consenso_salute: dati.scopi.salute,
        },
      });
      await registra(tx, autoreId, "modulo_consenso", modulo.id, "creazione", null, null);
      return modulo;
    });
  }

  trovaModulo(moduloId: string) {
    return this.prisma.moduloConsenso.findUnique({ where: { id: moduloId } });
  }

  // Ogni lettura della scheda di una famiglia (bambini, consensi, storie) lascia traccia (NFR-08).
  async registraLetturaScheda(famigliaId: string, autoreId: string) {
    await this.prisma.registroModifiche.create({
      data: { utente_id: autoreId, tabella: "famiglia", record_id: famigliaId, campo: "accesso", valore_nuovo: "scheda letta" },
    });
  }

  // Ogni lettura di una scansione lascia traccia: chi, quando, quale modulo (NFR-08; registro_modifiche copre anche gli accessi).
  async registraLetturaScansione(moduloId: string, autoreId: string) {
    await this.prisma.registroModifiche.create({
      data: { utente_id: autoreId, tabella: "modulo_consenso", record_id: moduloId, campo: "accesso", valore_nuovo: "scansione letta" },
    });
  }

  // La revoca va sul modulo più recente, con effetto immediato (FR-CON-01).
  async revoca(famigliaId: string, scopo: Scopo, adesso: Date, autoreId: string) {
    return this.prisma.$transaction(async (tx) => {
      const ultimo = await tx.moduloConsenso.findFirst({
        where: { famiglia_id: famigliaId },
        orderBy: { firmato_il: "desc" },
      });
      if (!ultimo) return null;
      const colonna = { padrino: "revoca_padrino_il", pubblicazione: "revoca_pubblicazione_il", compleanno: "revoca_compleanno_il", salute: "revoca_salute_il" } as const;
      const revocato = await tx.moduloConsenso.update({ where: { id: ultimo.id }, data: { [colonna[scopo]]: adesso } });
      await registra(tx, autoreId, "modulo_consenso", ultimo.id, colonna[scopo], null, adesso.toISOString());
      return revocato;
    });
  }
}
