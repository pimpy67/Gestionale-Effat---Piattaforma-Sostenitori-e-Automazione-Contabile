import { ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { PrismaService } from "../../../comune/database/prisma.service";
import { registra, registraCambi } from "../../../comune/database/registro-modifiche";
import { ErroreValidazione } from "../../../comune/errori/errore-validazione";
import { collegaPadrinoStorico } from "./collega-account";

type Tx = Prisma.TransactionClient;
const PADRINO = {
  id: true,
  nome: true,
  cognome: true,
  email: true,
  telefono: true,
  indizi_recupero: true,
  utente_id: true,
  adozioni: { where: { stato: "attiva" }, select: { bambino: { select: { codice: true, nome: true } } }, orderBy: { creato_il: "asc" } },
} satisfies Prisma.SostenitoreSelect;
export type Padrino = Prisma.SostenitoreGetPayload<{ select: typeof PADRINO }>;

export interface DatiPadrino {
  nome: string;
  cognome: string;
  email: string | null;
  telefono: string | null;
  indizi_recupero: string | null;
}

export interface NuovaAdozioneStorica {
  sostenitoreId: string;
  codiceBambino: string;
  inizio: Date;
  importo: number;
  annualita: { anno: number; stato: "pagata" | "in_attesa" }[];
}

const contiene = (contains: string) => ({ contains, mode: "insensitive" as const });
const uguale = (equals: string) => ({ equals, mode: "insensitive" as const });

// I padrini che sostenevano già un bambino prima del gestionale, e i bambini ancora senza padrino (AMM-09).
@Injectable()
export class RepositoryPadrini {
  constructor(private readonly prisma: PrismaService) {}

  async elenca(soloSenzaBambino: boolean, parole: string[], pagina: number, dimensione: number) {
    const where: Prisma.SostenitoreWhereInput = {
      padrino_storico: true,
      archiviato_il: null,
      ...(soloSenzaBambino && { adozioni: { none: { stato: "attiva" } } }),
      AND: parole.map((p) => ({ OR: [{ nome: contiene(p) }, { cognome: contiene(p) }, { email: contiene(p) }, { indizi_recupero: contiene(p) }] })),
    };
    const [totale, righe] = await this.prisma.$transaction([
      this.prisma.sostenitore.count({ where }),
      this.prisma.sostenitore.findMany({ where, select: PADRINO, orderBy: [{ cognome: "asc" }, { nome: "asc" }, { id: "asc" }], skip: (pagina - 1) * dimensione, take: dimensione }),
    ]);
    return { totale, righe };
  }

  async bambiniSenzaPadrino(parole: string[], pagina: number, dimensione: number) {
    const where: Prisma.BambinoWhereInput = {
      codice: { not: null },
      stato: "attivo",
      adozioni: { none: { stato: "attiva" } },
      AND: parole.map((p) => ({ OR: [{ nome: contiene(p) }, { cognome: contiene(p) }, { codice: contiene(p) }, { villaggio: contiene(p) }] })),
    };
    const [totale, righe] = await this.prisma.$transaction([
      this.prisma.bambino.count({ where }),
      this.prisma.bambino.findMany({
        where,
        select: { codice: true, nome: true, cognome: true, data_nascita: true, villaggio: true, richieste: { where: { stato: "aperta", categoria: { adozione: true } }, select: { id: true } } },
        orderBy: [{ nome: "asc" }, { id: "asc" }],
        skip: (pagina - 1) * dimensione,
        take: dimensione,
      }),
    ]);
    return { totale, righe };
  }

  // Stesso nome e cognome: si chiede conferma. Stessa email di chi ha già donato: è la stessa persona, si segna padrino storico.
  crea(dati: DatiPadrino, confermaDoppione: boolean, autoreId: string): Promise<Padrino> {
    return emailUnica(() =>
      this.prisma.$transaction(async (tx) => {
        const presente = dati.email ? await tx.sostenitore.findUnique({ where: { email: dati.email } }) : null;
        if (presente?.padrino_storico) throw emailPresente();
        if (presente) {
          const data = { padrino_storico: true, indizi_recupero: dati.indizi_recupero };
          await registraCambi(tx, autoreId, "sostenitore", presente, data);
          await tx.sostenitore.update({ where: { id: presente.id }, data });
          return leggi(tx, presente.id);
        }
        const omonimi = await tx.sostenitore.findMany({ where: { nome: uguale(dati.nome), cognome: uguale(dati.cognome) }, select: { email: true } });
        if (omonimi.length && !confermaDoppione) {
          const quali = omonimi.map((o) => o.email ?? "senza email").join(", ");
          throw new ConflictException(`Possibile doppione: ${dati.nome} ${dati.cognome} è già in archivio (${quali}).`);
        }
        const { id } = await tx.sostenitore.create({ data: { ...dati, padrino_storico: true, origine: "inserito_amministratore" } });
        await registra(tx, autoreId, "sostenitore", id, "creazione", null, "padrino storico");
        await this.cercaAccount(tx, dati.email);
        return leggi(tx, id);
      }),
    );
  }

  // Finché il padrino non ha un account i suoi dati li corregge l'amministratore; poi ci pensa lui dal profilo.
  aggiorna(id: string, dati: Partial<DatiPadrino>, autoreId: string): Promise<Padrino> {
    return emailUnica(() =>
      this.prisma.$transaction(async (tx) => {
        await tx.$queryRaw`SELECT id FROM sostenitore WHERE id = ${id}::uuid FOR UPDATE`;
        const prima = await tx.sostenitore.findUnique({ where: { id } });
        if (!prima?.padrino_storico) throw new NotFoundException("Padrino non trovato.");
        if (prima.utente_id) throw new ConflictException("Ha un account: i suoi dati li cambia lui dal profilo.");
        await registraCambi(tx, autoreId, "sostenitore", prima, { ...dati });
        await tx.sostenitore.update({ where: { id }, data: dati });
        await this.cercaAccount(tx, dati.email ?? null);
        return leggi(tx, id);
      }),
    );
  }

  // L'adozione storica nasce attiva e senza richiesta (AMM-09 AC-04). Un bambino ha un solo padrino (FR-ADO-01).
  abbina(nuova: NuovaAdozioneStorica, autoreId: string): Promise<Padrino> {
    return this.prisma.$transaction(async (tx) => {
      // Prima il bambino, come nei pagamenti e nell'uscita: nessuno si blocca a vicenda e il secondo aspetta il primo.
      const [bambino] = await tx.$queryRaw<{ id: string; stato: string }[]>`SELECT id, stato::text AS stato FROM bambino WHERE codice = ${nuova.codiceBambino} FOR UPDATE`;
      if (!bambino) throw new NotFoundException("Bambino non trovato.");
      if (bambino.stato !== "attivo") throw new ConflictException("Il bambino è uscito dal programma.");
      const padrino = await tx.sostenitore.findUnique({ where: { id: nuova.sostenitoreId } });
      if (!padrino?.padrino_storico || padrino.archiviato_il) throw new NotFoundException("Padrino non trovato.");
      if (await tx.adozione.count({ where: { bambino_id: bambino.id, stato: "attiva" } })) throw new ConflictException("Il bambino ha già un padrino.");
      const { id } = await tx.adozione.create({
        data: {
          sostenitore_id: padrino.id,
          bambino_id: bambino.id,
          importo_annuale_centesimi: nuova.importo,
          inizio: nuova.inizio,
          annualita: { create: nuova.annualita.map((a) => ({ ...a, importo_centesimi: nuova.importo })) },
        },
      });
      await registra(tx, autoreId, "adozione", id, "creazione", null, "adozione storica, confermata dalla referente");
      // La sua richiesta di adozione esce dalla vetrina: nessuno paga per un bambino che ha già un padrino.
      const aperte = await tx.richiesta.findMany({ where: { bambino_id: bambino.id, stato: "aperta", categoria: { adozione: true } }, select: { id: true } });
      for (const { id: richiestaId } of aperte) {
        await tx.richiesta.update({ where: { id: richiestaId }, data: { stato: "chiusa" } });
        await registra(tx, autoreId, "richiesta", richiestaId, "stato", "aperta", "chiusa");
      }
      return leggi(tx, padrino.id);
    });
  }

  // Si era già registrato con questa email: si collega subito.
  private async cercaAccount(tx: Tx, email: string | null): Promise<void> {
    const utente = email ? await tx.utente.findUnique({ where: { email }, select: { id: true } }) : null;
    if (utente) await collegaPadrinoStorico(tx, utente.id);
  }
}

const leggi = (tx: Tx, id: string): Promise<Padrino> => tx.sostenitore.findUniqueOrThrow({ where: { id }, select: PADRINO });
const emailPresente = () => new ErroreValidazione([{ campo: "email", messaggio: "Questa email è già di un'altra persona in archivio." }]);

async function emailUnica<T>(scrivi: () => Promise<T>): Promise<T> {
  try {
    return await scrivi();
  } catch (errore) {
    if (errore instanceof Prisma.PrismaClientKnownRequestError && errore.code === "P2002") throw emailPresente();
    throw errore;
  }
}
