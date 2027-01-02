import { Injectable } from "@nestjs/common";
import type { Prisma, StatoDonazione, StatoIntervento } from "@prisma/client";
import { PrismaService } from "../../../comune/database/prisma.service";
import { dopo, GIORNO } from "../../../comune/orologio/orologio";
import { CAPITOLO_CASSA } from "../../donazioni/dati/sostegno";
import { decadeIl } from "../../donazioni/dominio/impegni";
import { termineRinnovo } from "../../donazioni/dominio/rinnovi";
import { leggiImpostazioni } from "../../impostazioni/dati/repository-impostazioni";
import type { DateRinnovo } from "../../impostazioni/dominio/impostazioni";
import { mesiFa } from "../../interventi/dominio/cose-da-fare";
import { mancaPerApprovare } from "../../richieste/dominio/richieste";
import { limiti, type Periodo } from "../../../comune/elenchi/periodo";
import { nome, unisci } from "./nomi";

export const GRUPPI = ["controllo", "donazioni", "aiuti", "beneficiari", "persone", "scadenze", "flusso"] as const;
export const VOCI = [
  "segnalazioni", "richieste_senza_sostenitori", "invii_rifiutati", "donazioni_da_quadrare",
  "donazioni_confermate", "donazioni_dichiarate", "cassa_sostegno", "crediti_attivi",
  "interventi_pagato", "interventi_in_corso", "interventi_realizzato", "interventi_rendicontato", "prove_mancanti",
  "bambini_con_sostenitore", "bambini_senza_sostenitore", "famiglie_con_modulo", "famiglie_senza_modulo",
  "ospiti", "ospiti_sostenitori", "simpatizzanti", "sostenitori", "archiviati", "senza_codice_fiscale", "padrini_senza_bambino",
  "impegni_in_attesa", "adozioni_da_rinnovare", "adozioni_non_rinnovate",
  "bambini_da_confermare", "bozze_da_completare", "bozze_da_approvare", "richieste_aperte", "donazioni_da_confermare", "consegne_da_fare", "adozioni_senza_notizie",
] as const;
// Le voci con una data da rispettare, dalla più vicina (FR-REP-01).
export const SCADENZE = ["impegni_in_attesa", "crediti_attivi", "richieste_senza_sostenitori", "adozioni_da_rinnovare", "adozioni_non_rinnovate"] as const satisfies readonly Voce[];
export type Voce = (typeof VOCI)[number];

// Dalla famiglia al rinnovo, nell'ordine in cui il lavoro arriva. "chi" è chi deve fare la prossima mossa.
export const PASSI = ["preparare", "approvare", "sostenere", "incassare", "realizzare", "raccontare", "rinnovare"] as const;
export const CHI = ["amministratore", "volontario", "sostenitore"] as const;
export const FLUSSO = [
  { passo: "preparare", voci: [{ voce: "famiglie_senza_modulo", chi: "amministratore" }, { voce: "bambini_da_confermare", chi: "amministratore" }, { voce: "bozze_da_completare", chi: "volontario" }] },
  { passo: "approvare", voci: [{ voce: "bozze_da_approvare", chi: "amministratore" }] },
  { passo: "sostenere", voci: [{ voce: "richieste_senza_sostenitori", chi: "amministratore" }, { voce: "richieste_aperte", chi: "sostenitore" }] },
  { passo: "incassare", voci: [{ voce: "donazioni_da_confermare", chi: "amministratore" }, { voce: "donazioni_da_quadrare", chi: "amministratore" }, { voce: "impegni_in_attesa", chi: "sostenitore" }, { voce: "crediti_attivi", chi: "sostenitore" }] },
  { passo: "realizzare", voci: [{ voce: "consegne_da_fare", chi: "volontario" }, { voce: "prove_mancanti", chi: "volontario" }] },
  { passo: "raccontare", voci: [{ voce: "segnalazioni", chi: "amministratore" }, { voce: "adozioni_senza_notizie", chi: "volontario" }] },
  { passo: "rinnovare", voci: [{ voce: "adozioni_non_rinnovate", chi: "amministratore" }, { voce: "adozioni_da_rinnovare", chi: "sostenitore" }] },
] as const satisfies readonly { passo: (typeof PASSI)[number]; voci: readonly { voce: Voce; chi: (typeof CHI)[number] }[] }[];
const PRIME = 3; // le righe mostrate nel flusso; le altre sono nell'elenco

export interface Riga {
  tipo: "persona" | "bambino" | "famiglia" | "intervento" | "richiesta" | null; // la scheda che si apre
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
const vuota: Riga = { tipo: null, id: null, titolo: "", dettaglio: null, data: null, importoCentesimi: null };

@Injectable()
export class RepositoryVista {
  constructor(private readonly prisma: PrismaService) {}

  async numeri(filtri: Filtri, soloOperative: boolean) {
    const fonti = Object.entries(await this.fonti(filtri)).filter(([, f]) => (soloOperative ? f.operativa : f.gruppo !== "scadenze" && f.gruppo !== "flusso"));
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

  // Il flusso del lavoro: per ogni passo che cosa aspetta, chi lo deve fare e le prime righe da aprire.
  async flusso(filtri: Filtri) {
    const fonti = await this.fonti(filtri);
    return Promise.all(
      FLUSSO.map(async ({ passo, voci }) => ({
        passo,
        voci: await Promise.all(
          voci.map(async ({ voce, chi }) => {
            const [numero, prime] = await Promise.all([fonti[voce].conta(), fonti[voce].righe(0, PRIME)]);
            return { voce, chi, numero, prime };
          }),
        ),
      })),
    );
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
    const { giorniSenzaSostenitori, bonificoDecadenza, rinnovo, mesiSenzaAggiornamenti } = await leggiImpostazioni(this.prisma);
    const registrati = (await this.prisma.ospite.findMany({ where: { utente_id: { not: null } }, select: { email: true } })).flatMap((o) => o.email ?? []);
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
      richieste_senza_sostenitori: { gruppo: "controllo", ...this.richieste({ stato: "aperta", approvata_il: { lte: dopo(adesso, -giorniSenzaSostenitori * GIORNO) } }) },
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
      impegni_in_attesa: { gruppo: "scadenze", ...this.impegni(bonificoDecadenza) },
      adozioni_da_rinnovare: { gruppo: "scadenze", ...this.annualita("in_attesa", rinnovo) },
      adozioni_non_rinnovate: { gruppo: "scadenze", ...this.annualita("non_rinnovata", rinnovo) },
      bambini_da_confermare: { gruppo: "flusso", ...this.daConfermare() },
      bozze_da_completare: { gruppo: "flusso", ...this.bozze({ OR: [{ nota_rimando: { not: null } }, { storia: "" }] }) },
      bozze_da_approvare: { gruppo: "flusso", ...this.bozze({ nota_rimando: null, storia: { not: "" } }) },
      richieste_aperte: { gruppo: "flusso", ...this.richieste({ stato: "aperta" }) },
      donazioni_da_confermare: { gruppo: "flusso", ...this.donazioni({ stato: "dichiarata" }, "asc") }, // tutte, anche dell'anno scorso
      consegne_da_fare: { gruppo: "flusso", ...this.consegne() },
      adozioni_senza_notizie: { gruppo: "flusso", ...this.senzaNotizie(mesiFa(adesso, mesiSenzaAggiornamenti)) },
    };
  }

  // Le donazioni in cui le voci non fanno il totale pagato: un numero sbagliato si vede, non si nasconde (AC-04).
  private async daQuadrare(): Promise<string[]> {
    const righe = await this.prisma.$queryRaw<{ id: string }[]>`
      SELECT d.id FROM donazione d LEFT JOIN quota_donazione q ON q.donazione_id = d.id
      WHERE d.stato IN ('dichiarata', 'confermata') GROUP BY d.id HAVING coalesce(sum(q.importo_centesimi), 0) <> d.importo_centesimi`;
    return righe.map((r) => r.id);
  }

  private donazioni(where: Prisma.DonazioneWhereInput, ordine: "asc" | "desc" = "desc") {
    return {
      conta: () => this.prisma.donazione.count({ where }),
      totale: async () => (await this.prisma.donazione.aggregate({ where, _sum: { importo_centesimi: true } }))._sum.importo_centesimi ?? 0,
      righe: async (skip: number, take: number) =>
        (await this.prisma.donazione.findMany({ where, include: { sostenitore: true, quote: { select: { capitolo: { select: { nome: true } } } } }, orderBy: [{ pagata_il: ordine }, { id: ordine }], skip, take })).map((d) => ({
          ...vuota,
          tipo: "persona" as const,
          id: d.sostenitore_id,
          titolo: nome(d.sostenitore),
          dettaglio: unisci(...new Set(d.quote.map((q) => q.capitolo.nome))),
          data: d.pagata_il,
          importoCentesimi: d.importo_centesimi,
        })),
    };
  }

  // Chi ha scelto il bonifico e non ha ancora mandato la quietanza; la data è quella in cui l'impegno decade.
  private impegni(giorni: number) {
    const where = { stato: "impegno", metodo: "bonifico" } satisfies Prisma.DonazioneWhereInput;
    return {
      conta: () => this.prisma.donazione.count({ where }),
      righe: async (skip: number, take: number) =>
        (await this.prisma.donazione.findMany({ where, include: { sostenitore: true }, orderBy: [{ creato_il: "asc" }, { id: "asc" }], skip, take })).map((d) => ({ ...vuota, tipo: "persona" as const, id: d.sostenitore_id, titolo: nome(d.sostenitore), dettaglio: d.sostenitore.email, data: decadeIl(d.creato_il, giorni), importoCentesimi: d.importo_centesimi })),
    };
  }

  private annualita(stato: "in_attesa" | "non_rinnovata", rinnovo: DateRinnovo) {
    const where = { stato, adozione: { stato: "attiva" } } satisfies Prisma.AnnualitaAdozioneWhereInput;
    return {
      conta: () => this.prisma.annualitaAdozione.count({ where }),
      righe: async (skip: number, take: number) =>
        (await this.prisma.annualitaAdozione.findMany({ where, include: { adozione: { include: { bambino: true, sostenitore: true } } }, orderBy: [{ anno: "asc" }, { id: "asc" }], skip, take })).map((a) => ({
          tipo: "bambino" as const,
          id: a.adozione.bambino.codice,
          titolo: a.adozione.bambino.nome,
          dettaglio: unisci(a.adozione.bambino.codice, nome(a.adozione.sostenitore), `anno ${a.anno}`),
          data: termineRinnovo(a.anno, rinnovo),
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
          tipo: "persona" as const,
          id: q.donazione.sostenitore_id,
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
          tipo: "persona" as const,
          id: c.donazione.sostenitore_id,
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

  // Le bozze dalla più vecchia, con ciò che impedisce di approvarle: la stessa regola dell'approvazione (AMM-01 AC-02).
  private bozze(filtro: Prisma.RichiestaWhereInput) {
    const where: Prisma.RichiestaWhereInput = { stato: "bozza", ...filtro };
    const conModuli = { select: { codice: true, _count: { select: { moduli_consenso: true } } } } as const;
    return {
      conta: () => this.prisma.richiesta.count({ where }),
      righe: async (skip: number, take: number) =>
        (
          await this.prisma.richiesta.findMany({
            where,
            include: { categoria: true, famiglia: conModuli, bambino: { select: { nome: true, codice: true, stato: true, famiglia: conModuli } } },
            orderBy: [{ creato_il: "asc" }, { id: "asc" }],
            skip,
            take,
          })
        ).map((r) => {
          const moduli = (r.bambino?.famiglia ?? r.famiglia)?._count.moduli_consenso ?? 0;
          const manca = mancaPerApprovare({ storia: r.storia, moduloCaricato: moduli > 0, bambino: r.bambino });
          return {
            tipo: "richiesta" as const,
            id: r.id,
            titolo: r.titolo,
            dettaglio: unisci(r.bambino?.nome ?? r.famiglia?.codice, r.categoria.nome, r.nota_rimando, ...manca),
            data: r.creato_il,
            importoCentesimi: r.costo_centesimi,
          };
        }),
    };
  }

  // Senza conferma il bambino non ha il codice e le sue richieste non si approvano. Si conferma dalla scheda della famiglia.
  private daConfermare() {
    const where = { stato: "attivo", codice: null } satisfies Prisma.BambinoWhereInput;
    return {
      conta: () => this.prisma.bambino.count({ where }),
      righe: async (skip: number, take: number) =>
        (await this.prisma.bambino.findMany({ where, include: { famiglia: true }, orderBy: [{ creato_il: "asc" }, { id: "asc" }], skip, take })).map((b) => ({ ...vuota, tipo: "famiglia" as const, id: b.famiglia_id, titolo: [b.nome, b.cognome].filter(Boolean).join(" "), dettaglio: unisci(b.famiglia.codice, b.villaggio), data: b.creato_il })),
    };
  }

  // Le voci fisse pagate che aspettano una consegna (FR-INT-08): una riga per tipo, perché la consegna è una sola per tutte.
  private consegne() {
    const where = { intervento_id: null, categoria: { tipo: "voce_fissa" }, donazione: { stato: PAGATE } } satisfies Prisma.QuotaDonazioneWhereInput;
    return {
      conta: async () => (await this.prisma.quotaDonazione.groupBy({ by: ["categoria_id"], where })).length,
      righe: async (salta: number, quante: number) => {
        const quote = await this.prisma.quotaDonazione.findMany({ where, include: { categoria: true, donazione: { select: { id: true, pagata_il: true } } }, orderBy: [{ donazione: { pagata_il: "asc" } }, { id: "asc" }] });
        const tipi = new Map<string, { nome: string; dal: Date; donazioni: Set<string>; totale: number }>();
        for (const q of quote) {
          const tipo = tipi.get(q.categoria_id!) ?? { nome: q.categoria!.nome, dal: q.donazione.pagata_il, donazioni: new Set<string>(), totale: 0 };
          tipo.donazioni.add(q.donazione.id);
          tipo.totale += q.importo_centesimi;
          tipi.set(q.categoria_id!, tipo);
        }
        return [...tipi.values()].slice(salta, salta + quante).map((c) => ({ ...vuota, titolo: c.nome, dettaglio: c.donazioni.size === 1 ? "1 donazione" : `${c.donazioni.size} donazioni`, data: c.dal, importoCentesimi: c.totale }));
      },
    };
  }

  // I bambini adottati di cui il padrino non riceve niente da troppo tempo. Una prova di un aiuto non conta: il padrino non la vede.
  private senzaNotizie(primaDi: Date) {
    const where = { stato: "attiva", inizio: { lt: primaDi }, bambino: { stato: "attivo", contenuti: { none: { creato_il: { gte: primaDi }, prova_id: null, nascosto: false } } } } satisfies Prisma.AdozioneWhereInput;
    return {
      conta: () => this.prisma.adozione.count({ where }),
      righe: async (skip: number, take: number) =>
        (
          await this.prisma.adozione.findMany({
            where,
            include: { sostenitore: true, bambino: { include: { contenuti: { where: { prova_id: null, nascosto: false }, orderBy: { creato_il: "desc" }, take: 1 } } } },
            orderBy: [{ inizio: "asc" }, { id: "asc" }],
            skip,
            take,
          })
        ).map((a) => ({ ...vuota, tipo: "bambino" as const, id: a.bambino.codice, titolo: a.bambino.nome, dettaglio: unisci(a.bambino.codice, `padrino: ${nome(a.sostenitore)}`), data: a.bambino.contenuti[0]?.creato_il ?? null })),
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
        (await this.prisma.famiglia.findMany({ where, orderBy: [{ codice: "asc" }, { id: "asc" }], skip, take })).map((f) => ({ ...vuota, tipo: "famiglia" as const, id: f.id, titolo: f.genitore_tutore, dettaglio: unisci(f.codice, f.villaggio) })),
    };
  }

  // Chi chiede il link più volte ha più righe con la stessa email: si conta una volta sola.
  // Chi entra con il link diretto non lascia l'email e non si conta (FR-REG-08).
  private ospiti(filtro: Prisma.OspiteWhereInput) {
    const where: Prisma.OspiteWhereInput = { AND: [filtro, { email: { not: null } }] };
    const tutti = () => this.prisma.ospite.findMany({ where, distinct: ["email"], include: { utente: true }, orderBy: [{ email: "asc" }, { creato_il: "desc" }] });
    return {
      conta: async () => (await this.prisma.ospite.groupBy({ by: ["email"], where })).length,
      righe: async (salta: number, quante: number) =>
        (await tutti()).slice(salta, salta + quante).map((o) => ({ ...vuota, ...(o.utente && { tipo: "persona" as const, id: o.utente_id }), titolo: o.utente ? nome(o.utente) : o.email!, dettaglio: o.utente ? o.email : null, data: o.creato_il })),
    };
  }

  private utenti(where: Prisma.UtenteWhereInput) {
    return {
      conta: () => this.prisma.utente.count({ where }),
      righe: async (skip: number, take: number) =>
        (await this.prisma.utente.findMany({ where, orderBy: [{ cognome: "asc" }, { nome: "asc" }, { id: "asc" }], skip, take })).map((u) => ({ ...vuota, tipo: "persona" as const, id: u.id, titolo: nome(u), dettaglio: u.email, data: u.creato_il })),
    };
  }

  private sostenitori(where: Prisma.SostenitoreWhereInput) {
    return {
      conta: () => this.prisma.sostenitore.count({ where }),
      righe: async (skip: number, take: number) =>
        (await this.prisma.sostenitore.findMany({ where, include: { utente: true }, orderBy: [{ cognome: "asc" }, { nome: "asc" }, { id: "asc" }], skip, take })).map((s) => ({
          ...vuota,
          tipo: "persona" as const,
          id: s.id,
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
