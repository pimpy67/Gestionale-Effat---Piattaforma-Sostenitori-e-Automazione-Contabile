import { Injectable } from "@nestjs/common";
import type { Prisma } from "@prisma/client";
import { PrismaService } from "../../../comune/database/prisma.service";
import { comeModulo } from "../../famiglie/dati/repository-famiglie";
import { type Caselle, consensiEffettivi, moduloCorrente } from "../../famiglie/dominio/consensi";
import type { TipoInvio } from "../dominio/invii";

const MASSIMO_CANDIDATI = 10; // per tipo: se sono di più il volontario scrive qualche lettera in più
export const DA_RENDICONTARE = { stato: { not: "rendicontato" as const } };
const CON_AIUTI = { interventi: { some: DA_RENDICONTARE } };

// I bambini che hanno senso per quel tipo di invio (FR-BOT-05). "tutti" allarga la ricerca.
const BAMBINI: Record<TipoInvio, Prisma.BambinoWhereInput> = {
  richiesta_aiuto: { adozioni: { none: { stato: "attiva" } }, richieste: { none: { stato: "aperta" } } },
  aiuto_consegnato: CON_AIUTI,
  aggiornamento: { adozioni: { some: { stato: "attiva" } } },
};

export interface Candidato {
  tipo: "bambino" | "famiglia";
  codice: string;
  nome: string;
  nascita: Date | null;
  villaggio: string;
  fotoId: string | null;
}

// Che cosa può chiedere il bot sui beneficiari: solo dati che un volontario vede già (FR-BOT-05).
@Injectable()
export class RepositoryBeneficiari {
  constructor(private readonly prisma: PrismaService) {}

  async cerca(tipo: TipoInvio, parole: string[], tutti: boolean): Promise<Candidato[]> {
    const contiene = (contains: string) => ({ contains, mode: "insensitive" as const });
    const conFamiglie = tipo !== "aggiornamento" && (tutti || tipo === "aiuto_consegnato"); // un aggiornamento va sempre nella scheda di un bambino
    const [bambini, famiglie] = await Promise.all([
      this.prisma.bambino.findMany({
        where: {
          codice: { not: null },
          ...(tipo === "aiuto_consegnato" ? {} : { stato: "attivo" }), // un aiuto già pagato si rendiconta anche se il bambino è uscito
          AND: [...(tutti ? [] : [BAMBINI[tipo]]), ...parole.map((p) => ({ OR: [{ nome: contiene(p) }, { codice: contiene(p) }, { villaggio: contiene(p) }] }))],
        },
        select: { id: true, codice: true, nome: true, data_nascita: true, villaggio: true, famiglia: { select: { moduli_consenso: true } } },
        orderBy: [{ nome: "asc" }, { codice: "asc" }],
        take: MASSIMO_CANDIDATI,
      }),
      conFamiglie
        ? this.prisma.famiglia.findMany({
            where: { codice: { not: null }, AND: [...(tutti ? [] : [CON_AIUTI]), ...parole.map((p) => ({ OR: [{ codice: contiene(p) }, { villaggio: contiene(p) }, { bambini: { some: { nome: contiene(p) } } }] }))] },
            select: { codice: true, villaggio: true, bambini: { select: { nome: true }, orderBy: { nome: "asc" } } },
            orderBy: { codice: "asc" },
            take: MASSIMO_CANDIDATI,
          })
        : [],
    ]);
    const pubblicabili = bambini.filter((b) => consensi(b.famiglia).pubblicazione).map((b) => b.id);
    const foto = await this.prisma.contenuto.findMany({
      where: { bambino_id: { in: pubblicabili }, prova_id: null, tipo: "foto", visibilita: "pubblica", nascosto: false, percorso_file: { not: null } },
      select: { id: true, bambino_id: true },
      orderBy: { creato_il: "desc" },
      distinct: ["bambino_id"],
    });
    return [
      ...bambini.map((b) => ({ tipo: "bambino" as const, codice: b.codice!, nome: b.nome, nascita: b.data_nascita, villaggio: b.villaggio, fotoId: foto.find((f) => f.bambino_id === b.id)?.id ?? null })),
      ...famiglie.map((f) => ({ tipo: "famiglia" as const, codice: f.codice!, nome: f.bambini.map((b) => b.nome).join(", "), nascita: null, villaggio: f.villaggio, fotoId: null })),
    ];
  }

  trova(codice: string) {
    return trovaBeneficiario(this.prisma, codice);
  }

  daRendicontare(codice: string) {
    return this.prisma.intervento.findMany({
      where: { ...DA_RENDICONTARE, OR: [{ bambino: { codice } }, { famiglia: { codice } }] },
      select: {
        id: true,
        stato: true,
        creato_il: true,
        categoria: { select: { nome: true } },
        richiesta: { select: { titolo: true } },
        prove: { orderBy: [{ ordine: "asc" }, { nome: "asc" }], select: { id: true, nome: true, _count: { select: { contenuti: { where: { nascosto: false } } } } } },
      },
      orderBy: [{ creato_il: "asc" }, { id: "asc" }],
    });
  }

  categorie() {
    return this.prisma.categoria.findMany({ include: { voci_checklist: { orderBy: [{ ordine: "asc" }, { nome: "asc" }] } }, orderBy: [{ gruppo: "asc" }, { nome: "asc" }] });
  }
}

const consensi = (famiglia: { moduli_consenso: Parameters<typeof comeModulo>[0][] }): Caselle => consensiEffettivi(moduloCorrente(famiglia.moduli_consenso.map(comeModulo)));

// Un bambino (BAM-) o una famiglia (FAM-), con i consensi di adesso. null se il codice non esiste.
export async function trovaBeneficiario(tx: Prisma.TransactionClient, codice: string): Promise<{ id: string; bambino: boolean; nome: string | null; stato: string; consensi: Caselle } | null> {
  if (codice.startsWith("BAM-")) {
    const b = await tx.bambino.findUnique({ where: { codice }, select: { id: true, nome: true, stato: true, famiglia: { select: { moduli_consenso: true } } } });
    return b && { id: b.id, bambino: true, nome: b.nome, stato: b.stato, consensi: consensi(b.famiglia) };
  }
  const f = await tx.famiglia.findUnique({ where: { codice }, select: { id: true, moduli_consenso: true } });
  return f && { id: f.id, bambino: false, nome: null, stato: "attivo", consensi: consensi(f) };
}
