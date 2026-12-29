import { Injectable } from "@nestjs/common";
import type { Prisma } from "@prisma/client";
import { PrismaService } from "../../../comune/database/prisma.service";
import { parole } from "../../../comune/ricerca";
import { nome, unisci } from "./nomi";

export interface Trovato {
  tipo: "persona" | "bambino" | "famiglia";
  id: string;
  titolo: string;
  dettaglio: string | null;
}

const MASSIMO_TROVATI = 20;
export const MASSIMO_RIGHE = 100; // di ogni elenco della situazione si mostrano le ultime
const CODICE_MINIMO = 5;
const PAGATE: Prisma.DonazioneWhereInput = { stato: { in: ["dichiarata", "confermata"] } };
// "%" e "_" per il database vogliono dire "qualsiasi testo": qui sono caratteri come gli altri.
const contiene = (testo: string) => ({ contains: testo.replace(/[\\%_]/g, "\\$&"), mode: "insensitive" as const });

@Injectable()
export class RepositoryPersone {
  constructor(private readonly prisma: PrismaService) {}

  // Per nome, email, codice fiscale o IBAN; i beneficiari per nome o codice (FR-REP-02).
  async cerca(testo: string): Promise<Trovato[]> {
    const tutte = parole(testo);
    if (!tutte.length) return [];
    const codice = testo.replace(/\s/g, ""); // l'IBAN si copia spesso a gruppi di quattro
    const account = tutte.map((p) => ({ OR: [{ nome: contiene(p) }, { cognome: contiene(p) }, { email: contiene(p) }] }));
    const [sostenitori, utenti, bambini, famiglie] = await Promise.all([
      this.prisma.sostenitore.findMany({
        where: {
          OR: [
            { AND: tutte.map((p) => ({ OR: [{ nome: contiene(p) }, { cognome: contiene(p) }, { ragione_sociale: contiene(p) }, { email: contiene(p) }] })) },
            { utente: { AND: account } },
            ...(codice.length >= CODICE_MINIMO ? [{ codice_fiscale: contiene(codice) }, { avente_diritto_cf: contiene(codice) }, { iban: { some: { iban: contiene(codice) } } }] : []),
          ],
        },
        include: { utente: true },
        orderBy: [{ cognome: "asc" }, { nome: "asc" }, { id: "asc" }],
        take: MASSIMO_TROVATI,
      }),
      this.prisma.utente.findMany({ where: { sostenitore: null, AND: account }, orderBy: [{ cognome: "asc" }, { nome: "asc" }, { id: "asc" }], take: MASSIMO_TROVATI }),
      this.prisma.bambino.findMany({ where: { AND: tutte.map((p) => ({ OR: [{ nome: contiene(p) }, { cognome: contiene(p) }, { codice: contiene(p) }] })), codice: { not: null } }, orderBy: [{ nome: "asc" }, { id: "asc" }], take: MASSIMO_TROVATI }),
      this.prisma.famiglia.findMany({ where: { AND: tutte.map((p) => ({ OR: [{ genitore_tutore: contiene(p) }, { codice: contiene(p) }] })) }, orderBy: { codice: "asc" }, take: MASSIMO_TROVATI }),
    ]);
    return [
      ...sostenitori.map((s) => ({ tipo: "persona" as const, id: s.id, titolo: nome(s.nome || s.ragione_sociale || !s.utente ? s : s.utente), dettaglio: unisci(s.email ?? s.utente?.email, s.archiviato_il && "archiviato") })),
      ...utenti.map((u) => ({ tipo: "persona" as const, id: u.id, titolo: nome(u), dettaglio: u.email })),
      ...bambini.map((b) => ({ tipo: "bambino" as const, id: b.codice!, titolo: [b.nome, b.cognome].filter(Boolean).join(" "), dettaglio: unisci(b.codice, b.villaggio) })),
      ...famiglie.map((f) => ({ tipo: "famiglia" as const, id: f.id, titolo: f.genitore_tutore, dettaglio: unisci(f.codice, f.villaggio) })),
    ];
  }

  // L'id è del sostenitore o, per chi non ha mai donato, dell'account.
  async situazione(id: string) {
    const sostenitore = await this.prisma.sostenitore.findFirst({ where: { OR: [{ id }, { utente_id: id }] }, include: { iban: { orderBy: { creato_il: "asc" } } } });
    const utente = await this.prisma.utente.findUnique({ where: { id: sostenitore ? (sostenitore.utente_id ?? id) : id }, include: { ruoli: true } });
    if (!sostenitore && !utente) return null;
    const di = { sostenitore_id: sostenitore?.id ?? id };
    const [take, email] = [MASSIMO_RIGHE, { OR: [di, ...(utente ? [{ utente_id: utente.id }] : [])] }];
    const [donazioni, totaleDonazioni, adozioni, interventi, totaleInterventi, crediti, comunicazioni, totaleComunicazioni] = await Promise.all([
      this.prisma.donazione.findMany({ where: di, include: { quote: { select: { capitolo: { select: { nome: true } }, categoria: { select: { nome: true } } } } }, orderBy: [{ pagata_il: "desc" }, { id: "desc" }], take }),
      this.prisma.donazione.count({ where: di }),
      this.prisma.adozione.findMany({ where: di, include: { bambino: true, annualita: { orderBy: { anno: "asc" } } }, orderBy: [{ stato: "asc" }, { inizio: "desc" }] }),
      this.prisma.intervento.findMany({ where: { quote: { some: { donazione: { ...di, ...PAGATE } } } }, include: { categoria: true, richiesta: true, bambino: true, famiglia: true }, orderBy: [{ creato_il: "desc" }, { id: "desc" }], take }),
      this.prisma.intervento.count({ where: { quote: { some: { donazione: { ...di, ...PAGATE } } } } }),
      this.prisma.creditoSolidale.findMany({ where: { donazione: di }, include: { categoria: true }, orderBy: [{ scade_il: "desc" }, { id: "desc" }], take }),
      this.prisma.emailInviata.findMany({ where: email, orderBy: [{ creato_il: "desc" }, { id: "desc" }], take }),
      this.prisma.emailInviata.count({ where: email }),
    ]);
    return { sostenitore, utente, donazioni, totaleDonazioni, adozioni, interventi, totaleInterventi, crediti, comunicazioni, totaleComunicazioni };
  }
}
export type Situazione = NonNullable<Awaited<ReturnType<RepositoryPersone["situazione"]>>>;
