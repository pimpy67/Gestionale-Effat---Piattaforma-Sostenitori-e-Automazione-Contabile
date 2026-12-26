import { Injectable } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { PrismaService } from "../../../comune/database/prisma.service";
import { prossimoCodice } from "../../../comune/database/codici";
import { registra, registraCambi } from "../../../comune/database/registro-modifiche";
import { ModuloConsenso, Scopo } from "../dominio/consensi";

const CON_MODULI = { moduli_consenso: true } satisfies Prisma.FamigliaInclude;
export type FamigliaConModuli = Prisma.FamigliaGetPayload<{ include: typeof CON_MODULI }>;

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
      const famiglia = await tx.famiglia.create({
        data: {
          codice: await prossimoCodice(tx, "FAM"),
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
      // Le richieste aperte si chiudono, così nessuno paga per chi non c'è più; bozze e già sostenute non si toccano (AMM-02 AC-04).
      const aperte = await tx.richiesta.findMany({ where: { bambino_id: id, stato: "aperta" }, select: { id: true } });
      for (const richiesta of aperte) {
        // La condizione si ripete nella scrittura: un pagamento arrivato nel frattempo la rende sostenuta, e resta com'è.
        const chiusa = await tx.richiesta.updateMany({ where: { id: richiesta.id, stato: "aperta" }, data: { stato: "chiusa" } });
        if (chiusa.count > 0) await registra(tx, autoreId, "richiesta", richiesta.id, "stato", "aperta", "chiusa");
      }
      return tx.bambino.findUniqueOrThrow({ where: { id } });
    });
  }

  // Il codice BAM si assegna alla conferma della scheda, una volta sola (FR-COD-01).
  async confermaBambino(bambinoId: string, autoreId: string) {
    return this.prisma.$transaction(async (tx) => {
      const bambino = await tx.bambino.findUnique({ where: { id: bambinoId } });
      if (!bambino || bambino.codice !== null) return bambino;
      const confermato = await tx.bambino.update({ where: { id: bambinoId }, data: { codice: await prossimoCodice(tx, "BAM") } });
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
