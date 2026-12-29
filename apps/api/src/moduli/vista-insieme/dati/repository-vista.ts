import { Injectable } from "@nestjs/common";
import type { Prisma, StatoDonazione, StatoIntervento } from "@prisma/client";
import { PrismaService } from "../../../comune/database/prisma.service";
import { dopo, GIORNO } from "../../../comune/orologio/orologio";
import { CAPITOLO_CASSA } from "../../donazioni/dati/sostegno";
import { decadeIl } from "../../donazioni/dominio/impegni";
import { termineRinnovo } from "../../donazioni/dominio/rinnovi";
import { limiti, type Periodo } from "../dominio/periodo";

export const GRUPPI = ["controllo", "donazioni", "aiuti", "beneficiari", "persone", "scadenze"] as const;
export const VOCI = [
  "segnalazioni", "richieste_senza_sostenitori", "invii_rifiutati", "donazioni_da_quadrare",
  "donazioni_confermate", "donazioni_dichiarate", "cassa_sostegno", "crediti_attivi",
  "interventi_pagato", "interventi_in_corso", "interventi_realizzato", "interventi_rendicontato", "prove_mancanti",
  "bambini_con_sostenitore", "bambini_senza_sostenitore", "famiglie_con_modulo", "famiglie_senza_modulo",
  "ospiti", "ospiti_sostenitori", "simpatizzanti", "sostenitori", "archiviati", "senza_codice_fiscale", "padrini_senza_bambino",
  "impegni_in_attesa", "adozioni_da_rinnovare", "adozioni_non_rinnovate",
] as const;
// Le voci con una data da rispettare, dalla più vicina (FR-REP-01).
export const SCADENZE = ["impegni_in_attesa", "crediti_attivi", "richieste_senza_sostenitori", "adozioni_da_rinnovare", "adozioni_non_rinnovate"] as const satisfies readonly Voce[];
export type Voce = (typeof VOCI)[number];

export interface Riga {
  tipo: "utente" | "bambino" | "famiglia" | "intervento" | "richiesta" | null; // la scheda che si apre
  id: string | null;
  titolo: string;
  dettaglio: string | null;
  data: Date | null;
  importoCentesimi: number | null;
}
export interface Filtri {
  periodo: Periodo;
  adesso: Date;
  categoriaId?: string;
}

// Da dove viene un numero: il conto e l'elenco usano la stessa condizione, così non possono dire cose diverse (NFR-17).
interface Fonte {
  gruppo: (typeof GRUPPI)[number];
  operativa?: true; // la vede anche il volontario (AMM-07 AC-06)
  conta(): Promise<number>;
  totale?(): Promise<number>; // la somma degli importi, in centesimi
  su?(): Promise<number>; // il conto è una parte di questo numero
  righe(salta: number, quante: number): Promise<Riga[]>;
}

const PAGATE = { in: ["dichiarata", "confermata"] satisfies StatoDonazione[] };
const STATI = ["pagato", "in_corso", "realizzato", "rendicontato"] satisfies StatoIntervento[];
const GIORNI_SENZA_SOSTENITORI = 30;
const vuota: Riga = { tipo: null, id: null, titolo: "", dettaglio: null, data: null, importoCentesimi: null };
const unisci = (...parti: (string | null | undefined)[]) => parti.filter(Boolean).join(" · ") || null;

interface Persona {
  nome: string | null;
  cognome: string | null;
  ragione_sociale?: string | null;
  email: string | null;
}
const nome = (p: Persona) => p.ragione_sociale || [p.nome, p.cognome].filter(Boolean).join(" ") || p.email || "—";

@Injectable()
export class RepositoryVista {
  constructor(private readonly prisma: PrismaService) {}

  async numeri(filtri: Filtri, soloOperative: boolean) {
    const fonti = Object.entries(await this.fonti(filtri)).filter(([, f]) => (soloOperative ? f.operativa : f.gruppo !== "scadenze"));
    return Promise.all(
      fonti.map(async ([voce, f]) => {
        const [numero, totaleCentesimi, su] = await Promise.all([f.conta(), f.totale?.() ?? null, f.su?.() ?? null]);
        return { voce: voce as Voce, gruppo: f.gruppo, numero, totaleCentesimi, su };
      }),
    );
  }

  // Per ogni scadenza quante sono e la data della prima.
  async scadenze(filtri: Filtri) {
    const fonti = await this.fonti(filtri);
    return Promise.all(
      SCADENZE.map(async (voce) => {
        const [numero, [prima]] = await Promise.all([fonti[voce].conta(), fonti[voce].righe(0, 1)]);
        return { voce, numero, prima: prima?.data ?? null };
      }),
    );
  }

  // C'è un estratto conto che arriva fino a quel giorno?
  async estrattoImportato(ultimoGiorno: string): Promise<boolean> {
    return (await this.prisma.estrattoConto.count({ where: { periodo_al: { gte: new Date(ultimoGiorno) } } })) > 0;
  }

  async elenco(voce: Voce, filtri: Filtri, salta: number, quante: number) {
    const fonte = (await this.fonti(filtri))[voce];
    const [totale, righe] = await Promise.all([fonte.conta(), fonte.righe(salta, quante)]);
    return { totale, righe };
  }

  // Quanti aiuti per ogni tipo e a che punto sono.
  async interventiPerTipo() {
    const [gruppi, categorie] = await Promise.all([
      this.prisma.intervento.groupBy({ by: ["categoria_id", "stato"], _count: true }),
      this.prisma.categoria.findMany({ where: { interventi: { some: {} } }, select: { id: true, nome: true }, orderBy: [{ nome: "asc" }, { id: "asc" }] }),
    ]);
    return categorie.map(({ id, nome }) => ({ categoriaId: id, nome, stati: STATI.map((stato) => ({ stato, numero: gruppi.find((g) => g.categoria_id === id && g.stato === stato)?._count ?? 0 })) }));
  }

  private async fonti({ periodo, adesso, categoriaId }: Filtri): Promise<Record<Voce, Fonte>> {
    const nelPeriodo = limiti(periodo);
    const giorni = await this.giorniSenzaSostenitori();
    const registrati = (await this.prisma.ospite.findMany({ where: { utente_id: { not: null } }, select: { email: true } })).map((o) => o.email);
    const pagate = { donazioni: { some: { stato: PAGATE } } };
    const conAdozione = { adozioni: { some: { stato: "attiva" as const } } };
    const senzaAdozione = { adozioni: { none: { stato: "attiva" as const } } };
    const donazioni = (stato: StatoDonazione) => ({ gruppo: "donazioni" as const, ...this.donazioni({ stato, pagata_il: nelPeriodo }) });
    const interventi = (where: Prisma.InterventoWhereInput) => ({ gruppo: "aiuti" as const, operativa: true as const, ...this.interventi({ ...where, categoria_id: categoriaId }) });
    const bambini = (where: Prisma.BambinoWhereInput) => ({ gruppo: "beneficiari" as const, operativa: true as const, ...this.bambini({ stato: "attivo", codice: { not: null }, ...where }) });
    const famiglie = (where: Prisma.FamigliaWhereInput) => ({ gruppo: "beneficiari" as const, operativa: true as const, ...this.famiglie({ codice: { not: null }, ...where }) });
    const sostenitori = (where: Prisma.SostenitoreWhereInput) => ({ gruppo: "persone" as const, ...this.sostenitori(where) });
    return {
      segnalazioni: { gruppo: "controllo", ...this.segnalazioni() },
      richieste_senza_sostenitori: { gruppo: "controllo", ...this.richieste({ stato: "aperta", approvata_il: { lte: dopo(adesso, -giorni * GIORNO) } }) },
      invii_rifiutati: { gruppo: "controllo", ...this.inviiRifiutati(nelPeriodo) },
      donazioni_da_quadrare: { gruppo: "controllo", ...this.donazioni({ id: { in: await this.daQuadrare() } }), totale: undefined },
      donazioni_confermate: donazioni("confermata"),
      donazioni_dichiarate: donazioni("dichiarata"),
      cassa_sostegno: { gruppo: "donazioni", ...this.cassa({ capitolo: { nome: CAPITOLO_CASSA }, donazione: { stato: PAGATE, pagata_il: nelPeriodo } }) },
      crediti_attivi: { gruppo: "donazioni", ...this.crediti({ stato: "attivo", scade_il: { gt: adesso } }) },
      interventi_pagato: interventi({ stato: "pagato" }),
      interventi_in_corso: interventi({ stato: "in_corso" }),
      interventi_realizzato: interventi({ stato: "realizzato" }),
      interventi_rendicontato: interventi({ stato: "rendicontato" }),
      prove_mancanti: interventi({ stato: { not: "rendicontato" }, prove: { some: { contenuti: { none: { nascosto: false } } } } }),
      bambini_con_sostenitore: bambini(conAdozione),
      bambini_senza_sostenitore: bambini(senzaAdozione),
      famiglie_con_modulo: famiglie({ moduli_consenso: { some: {} } }),
      famiglie_senza_modulo: famiglie({ moduli_consenso: { none: {} } }),
      ospiti: { gruppo: "persone", ...this.ospiti({ utente_id: null, email: { notIn: registrati } }) },
      ospiti_sostenitori: { gruppo: "persone", ...this.ospiti({ utente: { ruoli: { some: { ruolo: "sostenitore" } } } }), su: () => this.ospiti({}).conta() },
      simpatizzanti: { gruppo: "persone", ...this.utenti({ stato: "attivo", ruoli: { some: { ruolo: "simpatizzante" } } }) },
      sostenitori: sostenitori({ archiviato_il: null, OR: [{ padrino_storico: true }, pagate] }),
      archiviati: sostenitori({ archiviato_il: { not: null } }),
      senza_codice_fiscale: sostenitori({ archiviato_il: null, codice_fiscale: null, avente_diritto_cf: null, ...pagate }),
      padrini_senza_bambino: sostenitori({ archiviato_il: null, padrino_storico: true, ...senzaAdozione }),
      impegni_in_attesa: { gruppo: "scadenze", ...this.impegni() },
      adozioni_da_rinnovare: { gruppo: "scadenze", ...this.annualita("in_attesa") },
      adozioni_non_rinnovate: { gruppo: "scadenze", ...this.annualita("non_rinnovata") },
    };
  }

  private async giorniSenzaSostenitori(): Promise<number> {
    const riga = await this.prisma.impostazione.findUnique({ where: { chiave: "segnalazione_richieste_senza_sostenitori_giorni" } });
    return typeof riga?.valore === "number" && riga.valore > 0 ? riga.valore : GIORNI_SENZA_SOSTENITORI;
  }

  // Le donazioni in cui le voci non fanno il totale pagato: un numero sbagliato si vede, non si nasconde (AC-04).
  private async daQuadrare(): Promise<string[]> {
    const righe = await this.prisma.$queryRaw<{ id: string }[]>`
      SELECT d.id FROM donazione d LEFT JOIN quota_donazione q ON q.donazione_id = d.id
      WHERE d.stato IN ('dichiarata', 'confermata') GROUP BY d.id HAVING coalesce(sum(q.importo_centesimi), 0) <> d.importo_centesimi`;
    return righe.map((r) => r.id);
  }

  private donazioni(where: Prisma.DonazioneWhereInput) {
    return {
      conta: () => this.prisma.donazione.count({ where }),
      totale: async () => (await this.prisma.donazione.aggregate({ where, _sum: { importo_centesimi: true } }))._sum.importo_centesimi ?? 0,
      righe: async (skip: number, take: number) =>
        (await this.prisma.donazione.findMany({ where, include: { sostenitore: true, quote: { select: { capitolo: { select: { nome: true } } } } }, orderBy: [{ pagata_il: "desc" }, { id: "desc" }], skip, take })).map((d) => ({
          ...vuota,
          titolo: nome(d.sostenitore),
          dettaglio: unisci(...new Set(d.quote.map((q) => q.capitolo.nome))),
          data: d.pagata_il,
          importoCentesimi: d.importo_centesimi,
        })),
    };
  }

  // Chi ha scelto il bonifico e non ha ancora mandato la quietanza; la data è quella in cui l'impegno decade.
  private impegni() {
    const where = { stato: "impegno", metodo: "bonifico" } satisfies Prisma.DonazioneWhereInput;
    return {
      conta: () => this.prisma.donazione.count({ where }),
      righe: async (skip: number, take: number) =>
        (await this.prisma.donazione.findMany({ where, include: { sostenitore: true }, orderBy: [{ creato_il: "asc" }, { id: "asc" }], skip, take })).map((d) => ({ ...vuota, titolo: nome(d.sostenitore), dettaglio: d.sostenitore.email, data: decadeIl(d.creato_il), importoCentesimi: d.importo_centesimi })),
    };
  }

  private annualita(stato: "in_attesa" | "non_rinnovata") {
    const where = { stato, adozione: { stato: "attiva" } } satisfies Prisma.AnnualitaAdozioneWhereInput;
    return {
      conta: () => this.prisma.annualitaAdozione.count({ where }),
      righe: async (skip: number, take: number) =>
        (await this.prisma.annualitaAdozione.findMany({ where, include: { adozione: { include: { bambino: true, sostenitore: true } } }, orderBy: [{ anno: "asc" }, { id: "asc" }], skip, take })).map((a) => ({
          tipo: "bambino" as const,
          id: a.adozione.bambino.codice,
          titolo: a.adozione.bambino.nome,
          dettaglio: unisci(a.adozione.bambino.codice, nome(a.adozione.sostenitore), `anno ${a.anno}`),
          data: termineRinnovo(a.anno),
          importoCentesimi: a.importo_centesimi,
        })),
    };
  }

  private cassa(where: Prisma.QuotaDonazioneWhereInput) {
    return {
      conta: () => this.prisma.quotaDonazione.count({ where }),
      totale: async () => (await this.prisma.quotaDonazione.aggregate({ where, _sum: { importo_centesimi: true } }))._sum.importo_centesimi ?? 0,
      righe: async (skip: number, take: number) =>
        (await this.prisma.quotaDonazione.findMany({ where, include: { categoria: true, donazione: { include: { sostenitore: true } } }, orderBy: [{ donazione: { pagata_il: "desc" } }, { id: "desc" }], skip, take })).map((q) => ({
          ...vuota,
          titolo: nome(q.donazione.sostenitore),
          dettaglio: q.categoria?.nome ?? null,
          data: q.donazione.pagata_il,
          importoCentesimi: q.importo_centesimi,
        })),
    };
  }

  private crediti(where: Prisma.CreditoSolidaleWhereInput) {
    return {
      conta: () => this.prisma.creditoSolidale.count({ where }),
      totale: async () => (await this.prisma.creditoSolidale.aggregate({ where, _sum: { importo_centesimi: true } }))._sum.importo_centesimi ?? 0,
      righe: async (skip: number, take: number) =>
        (await this.prisma.creditoSolidale.findMany({ where, include: { categoria: true, donazione: { include: { sostenitore: true } } }, orderBy: [{ scade_il: "asc" }, { id: "asc" }], skip, take })).map((c) => ({
          ...vuota,
          titolo: nome(c.donazione.sostenitore),
          dettaglio: c.categoria.nome,
          data: c.scade_il,
          importoCentesimi: c.importo_centesimi,
        })),
    };
  }

  private interventi(where: Prisma.InterventoWhereInput) {
    return {
      conta: () => this.prisma.intervento.count({ where }),
      righe: async (skip: number, take: number) =>
        (
          await this.prisma.intervento.findMany({
            where,
            include: { categoria: true, richiesta: true, bambino: true, famiglia: true, prove: { where: { contenuti: { none: { nascosto: false } } }, orderBy: { ordine: "asc" } } },
            orderBy: [{ creato_il: "asc" }, { id: "asc" }],
            skip,
            take,
          })
        ).map((i) => ({
          ...vuota,
          tipo: "intervento" as const,
          id: i.id,
          titolo: i.richiesta?.titolo ?? i.categoria.nome,
          dettaglio: unisci(i.bambino ? [i.bambino.nome, i.bambino.codice].filter(Boolean).join(" ") : i.famiglia?.codice, i.prove.length ? `Mancano: ${i.prove.map((p) => p.nome).join(", ")}` : null),
          data: i.creato_il,
          importoCentesimi: i.costo_centesimi,
        })),
    };
  }

  private richieste(where: Prisma.RichiestaWhereInput) {
    return {
      conta: () => this.prisma.richiesta.count({ where }),
      righe: async (skip: number, take: number) =>
        (await this.prisma.richiesta.findMany({ where, include: { categoria: true }, orderBy: [{ approvata_il: "asc" }, { id: "asc" }], skip, take })).map((r) => ({
          tipo: "richiesta" as const,
          id: r.id,
          titolo: r.titolo,
          dettaglio: unisci(r.codice, r.categoria.nome),
          data: r.approvata_il,
          importoCentesimi: r.costo_centesimi,
        })),
    };
  }

  private bambini(where: Prisma.BambinoWhereInput) {
    return {
      conta: () => this.prisma.bambino.count({ where }),
      righe: async (skip: number, take: number) =>
        (await this.prisma.bambino.findMany({ where, orderBy: [{ nome: "asc" }, { id: "asc" }], skip, take })).map((b) => ({ ...vuota, tipo: "bambino" as const, id: b.codice, titolo: [b.nome, b.cognome].filter(Boolean).join(" "), dettaglio: unisci(b.codice, b.villaggio) })),
    };
  }

  private famiglie(where: Prisma.FamigliaWhereInput) {
    return {
      conta: () => this.prisma.famiglia.count({ where }),
      righe: async (skip: number, take: number) =>
        (await this.prisma.famiglia.findMany({ where, orderBy: [{ codice: "asc" }], skip, take })).map((f) => ({ ...vuota, tipo: "famiglia" as const, id: f.id, titolo: f.genitore_tutore, dettaglio: unisci(f.codice, f.villaggio) })),
    };
  }

  // Chi chiede il link più volte ha più righe con la stessa email: si conta una volta sola.
  private ospiti(where: Prisma.OspiteWhereInput) {
    const tutti = () => this.prisma.ospite.findMany({ where, distinct: ["email"], include: { utente: true }, orderBy: [{ email: "asc" }, { creato_il: "desc" }] });
    return {
      conta: async () => (await this.prisma.ospite.groupBy({ by: ["email"], where })).length,
      righe: async (salta: number, quante: number) =>
        (await tutti()).slice(salta, salta + quante).map((o) => ({ ...vuota, ...(o.utente && { tipo: "utente" as const, id: o.utente_id }), titolo: o.utente ? nome(o.utente) : o.email, dettaglio: o.utente ? o.email : null, data: o.creato_il })),
    };
  }

  private utenti(where: Prisma.UtenteWhereInput) {
    return {
      conta: () => this.prisma.utente.count({ where }),
      righe: async (skip: number, take: number) =>
        (await this.prisma.utente.findMany({ where, orderBy: [{ cognome: "asc" }, { nome: "asc" }, { id: "asc" }], skip, take })).map((u) => ({ ...vuota, tipo: "utente" as const, id: u.id, titolo: nome(u), dettaglio: u.email, data: u.creato_il })),
    };
  }

  private sostenitori(where: Prisma.SostenitoreWhereInput) {
    return {
      conta: () => this.prisma.sostenitore.count({ where }),
      righe: async (skip: number, take: number) =>
        (await this.prisma.sostenitore.findMany({ where, include: { utente: true }, orderBy: [{ cognome: "asc" }, { nome: "asc" }, { id: "asc" }], skip, take })).map((s) => ({
          ...vuota,
          ...(s.utente_id && { tipo: "utente" as const, id: s.utente_id }),
          titolo: nome(s.nome || s.ragione_sociale || !s.utente ? s : s.utente),
          dettaglio: unisci(s.email ?? s.utente?.email, s.padrino_storico ? "padrino storico" : null),
        })),
    };
  }

  private inviiRifiutati(nelPeriodo: { gte: Date; lt: Date }) {
    const where = { esito: "rifiutato", creato_il: nelPeriodo } satisfies Prisma.InvioBotWhereInput;
    return {
      conta: () => this.prisma.invioBot.count({ where }),
      righe: async (skip: number, take: number) =>
        (await this.prisma.invioBot.findMany({ where, include: { volontario: true }, orderBy: [{ creato_il: "desc" }, { id: "desc" }], skip, take })).map((i) => ({ ...vuota, titolo: nome(i.volontario), dettaglio: i.motivo_rifiuto, data: i.creato_il })),
    };
  }

  private segnalazioni() {
    const where = { stato: "aperta" } satisfies Prisma.SegnalazioneWhereInput;
    return {
      conta: () => this.prisma.segnalazione.count({ where }),
      righe: async (skip: number, take: number) => (await this.prisma.segnalazione.findMany({ where, orderBy: [{ creato_il: "desc" }, { id: "desc" }], skip, take })).map((s) => ({ ...vuota, titolo: s.descrizione, data: s.creato_il })),
    };
  }
}
