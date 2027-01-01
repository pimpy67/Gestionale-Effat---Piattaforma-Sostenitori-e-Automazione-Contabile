import { Injectable } from "@nestjs/common";
import { Prisma, type Sostenitore, type StatoDonazione } from "@prisma/client";
import { fraIstanti } from "../../../comune/elenchi/periodo";
import { PrismaService } from "../../../comune/database/prisma.service";
import { registra } from "../../../comune/database/registro-modifiche";
import { causaleStandard, type VoceCausale } from "../dominio/causale";
import { leggiImpostazioni } from "../../impostazioni/dati/repository-impostazioni";
import { scadenzaCredito } from "../dominio/crediti";
import { differenza } from "../dominio/impegni";
import type { VoceCarta } from "../dominio/voci-carta";
import { CAPITOLO_CASSA, capitolo, riapri, segnala, sostieni } from "./sostegno";
import { emailDi, sostenitoreDi } from "./repository-sostenitori";

const BENEFICIARIO = { bambino: { select: { codice: true, nome: true } } };
export const DETTAGLI = {
  quote: {
    orderBy: { id: "asc" },
    include: {
      capitolo: { select: { nome: true } },
      categoria: { select: { id: true, nome: true, percorso_foto: true } },
      richiesta: { select: { codice: true, titolo: true, categoria: { select: { nome: true, adozione: true, percorso_foto: true } }, ...BENEFICIARIO } },
      intervento: { select: { stato: true } },
      annualita_adozione: { select: { anno: true, adozione: { select: { id: true, richiesta: { select: { categoria: { select: { nome: true, percorso_foto: true } } } }, ...BENEFICIARIO } } } },
    },
  },
  quietanza: { select: { data_bonifico: true, importo_centesimi: true } },
  crediti_solidali: { orderBy: { importo_centesimi: "desc" }, select: { id: true, importo_centesimi: true, stato: true, scade_il: true, categoria: { select: { nome: true } } } },
} satisfies Prisma.DonazioneInclude;
export type DonazioneCompleta = Prisma.DonazioneGetPayload<{ include: typeof DETTAGLI }>;
const CON_SOSTENITORE = { ...DETTAGLI, sostenitore: { select: { nome: true, cognome: true, ragione_sociale: true, email: true, utente_id: true } } } satisfies Prisma.DonazioneInclude;
export type DonazioneConSostenitore = Prisma.DonazioneGetPayload<{ include: typeof CON_SOSTENITORE }>;

export type VoceDaPagare = { richiestaId: string } | { categoriaId: string; importoCentesimi: number } | { annualitaId: string };
export type EsitoImpegno = { esito: "creato" | "ripetuto"; donazione: DonazioneCompleta } | { esito: "non_disponibile" | "gia_in_attesa" };
// "percorso": il file della quietanza, oppure null se il bonifico l'ha visto l'amministratore sul conto (FR-DON-01).
export interface Pagamento {
  percorso: string | null;
  importoCentesimi: number;
  giorno: Date;
}
export interface PagamentoCarta {
  pagamentoId: string;
  importoCentesimi: number;
  metodo: "carta" | "satispay";
  giorno: Date;
}
export type EsitoPagamento = { esito: "dichiarata"; donazione: DonazioneConSostenitore } | { esito: "non_in_attesa" };

export interface FiltriDonazioni {
  stato?: StatoDonazione;
  utenteId?: string;
  anno?: number;
  dal?: string;
  al?: string;
  categoriaId?: string;
}

@Injectable()
export class RepositoryDonazioni {
  constructor(private readonly prisma: PrismaService) {}

  // L'impegno con bonifico: non prenota le richieste, che restano di chi paga per primo (FR-CAR-01).
  creaImpegno(utenteId: string, voci: VoceDaPagare[], chiave: string | null, adesso: Date): Promise<EsitoImpegno> {
    return this.prisma.$transaction(async (tx): Promise<EsitoImpegno> => {
      const chi = await sostenitoreDi(tx, utenteId);
      const chiaveCheckout = chiave && `${utenteId}:${chiave}`;
      const ripetuta = chiaveCheckout ? await tx.donazione.findUnique({ where: { chiave_checkout: chiaveCheckout }, include: DETTAGLI }) : null;
      if (ripetuta) return { esito: "ripetuto", donazione: ripetuta };

      const pronte = await prepara(tx, chi.id, voci);
      if (typeof pronte === "string") return { esito: pronte };
      const { quote, perCausale } = pronte;

      const { altro, ...avente } = aventeDiritto(chi);
      const donazione = await tx.donazione.create({
        data: {
          sostenitore_id: chi.id,
          importo_centesimi: quote.reduce((somma, q) => somma + q.importo_centesimi, 0),
          metodo: "bonifico",
          stato: "impegno",
          pagata_il: adesso, // provvisoria: con la quietanza diventa la data del bonifico
          creato_il: adesso,
          causale: causaleStandard(avente, altro, perCausale),
          chiave_checkout: chiaveCheckout,
          regola_accettata_il: adesso,
          avente_diritto_nome: avente.nome,
          avente_diritto_cognome: avente.cognome,
          avente_diritto_cf: avente.codiceFiscale,
          quote: { create: quote },
        },
        include: DETTAGLI,
      });
      await togliDalCarrello(tx, utenteId, quote);
      return { esito: "creato", donazione };
    });
  }

  trova(id: string): Promise<DonazioneConSostenitore | null> {
    return this.prisma.donazione.findUnique({ where: { id }, include: CON_SOSTENITORE });
  }

  // Con la quietanza, o con il bonifico visto dall'amministratore, la donazione è "dichiarata" e chi arriva
  // per primo sostiene la richiesta (SOS-05 AC-02, AC-09).
  registraPagamento(id: string, autoreId: string, dati: Pagamento, adesso: Date): Promise<EsitoPagamento> {
    return this.prisma.$transaction(async (tx): Promise<EsitoPagamento> => {
      const { count } = await tx.donazione.updateMany({ where: { id, stato: "impegno" }, data: { stato: "dichiarata", pagata_il: dati.giorno, importo_centesimi: dati.importoCentesimi } });
      if (count === 0) return { esito: "non_in_attesa" };
      const donazione = await tx.donazione.findUniqueOrThrow({ where: { id }, include: { quote: { include: { richiesta: true } }, sostenitore: { select: { utente_id: true } } } });
      if (dati.percorso) await tx.quietanza.create({ data: { donazione_id: id, percorso_file: dati.percorso, importo_centesimi: dati.importoCentesimi, data_bonifico: dati.giorno } });

      const attesi = donazione.quote.reduce((somma, q) => somma + q.importo_centesimi, 0);
      const { inCassa, mancanti } = differenza(dati.importoCentesimi, attesi);
      if (inCassa) await tx.quotaDonazione.create({ data: { donazione_id: id, capitolo_id: await capitolo(tx, CAPITOLO_CASSA), importo_centesimi: inCassa } });
      if (mancanti) await segnala(tx, "quietanza_importo_minore", `Il bonifico è più basso delle voci scelte: mancano ${(mancanti / 100).toFixed(2)} euro.`, id);

      await assegna(tx, donazione, dati.giorno, adesso);
      const { utente_id } = donazione.sostenitore;
      if (utente_id) await diventaSostenitore(tx, utente_id);
      await registra(tx, autoreId, "donazione", id, "stato", "impegno", dati.percorso ? "dichiarata" : "dichiarata: bonifico visto sul conto");
      return { esito: "dichiarata", donazione: await tx.donazione.findUniqueOrThrow({ where: { id }, include: CON_SOSTENITORE }) };
    });
  }

  // Che cosa si sta per pagare con la carta, con i prezzi del server. Nella pagina di Stripe solo tipo e codice.
  preparaCarta(utenteId: string, voci: VoceDaPagare[]): Promise<{ email: string; voci: (VoceCarta & { nome: string })[] } | "non_disponibile" | "gia_in_attesa"> {
    return this.prisma.$transaction(async (tx) => {
      const chi = await sostenitoreDi(tx, utenteId);
      const pronte = await prepara(tx, chi.id, voci);
      if (typeof pronte === "string") return pronte;
      return {
        email: emailDi(chi),
        voci: pronte.quote.map((q, i) => {
          const { categoria, codiceRichiesta, codiceBambino } = pronte.perCausale[i]!;
          const chiave = q.richiesta_id ? { tipo: "richiesta" as const, id: q.richiesta_id } : q.categoria_id ? { tipo: "categoria" as const, id: q.categoria_id } : { tipo: "annualita" as const, id: q.annualita_adozione_id! };
          return { ...chiave, importo: q.importo_centesimi, nome: [categoria, codiceRichiesta ?? codiceBambino].filter(Boolean).join(" ") };
        }),
      };
    });
  }

  async idPerPagamento(pagamentoId: string): Promise<string | null> {
    return (await this.prisma.donazione.findUnique({ where: { stripe_id: pagamentoId }, select: { id: true } }))?.id ?? null;
  }

  // Il pagamento con carta è riuscito: la donazione nasce già confermata (SOS-04 AC-01). I soldi sono arrivati, quindi
  // si registra sempre: quello che nel frattempo non è più possibile diventa credito o segnalazione (AC-03).
  registraCarta(utenteId: string, voci: VoceCarta[], dati: PagamentoCarta, adesso: Date): Promise<{ nuova: boolean; donazione: DonazioneConSostenitore }> {
    return this.prisma.$transaction(async (tx) => {
      const chi = await sostenitoreDi(tx, utenteId); // mette in fila le conferme dello stesso pagamento (AC-04)
      const gia = await tx.donazione.findUnique({ where: { stripe_id: dati.pagamentoId }, include: CON_SOSTENITORE });
      if (gia) return { nuova: false, donazione: gia };

      const quote: Quota[] = [];
      for (const voce of voci) quote.push(await quotaPagata(tx, voce, chi.id));
      const { altro: _, ...avente } = aventeDiritto(chi);
      const donazione = await tx.donazione.create({
        data: {
          sostenitore_id: chi.id,
          importo_centesimi: dati.importoCentesimi,
          metodo: dati.metodo,
          stato: "confermata",
          pagata_il: dati.giorno,
          confermata_il: adesso,
          stripe_id: dati.pagamentoId,
          regola_accettata_il: adesso, // senza accettarla la pagina di pagamento non si apre
          avente_diritto_nome: avente.nome,
          avente_diritto_cognome: avente.cognome,
          avente_diritto_cf: avente.codiceFiscale,
          quote: { create: quote },
        },
        include: { quote: { include: { richiesta: true } } },
      });
      if (quote.some((q) => !q.richiesta_id && !q.categoria_id && !q.annualita_adozione_id)) {
        await segnala(tx, "pagamento_da_verificare", "Pagamento con carta per una voce che non c'è più: decidi la destinazione.", donazione.id);
      }
      await assegna(tx, donazione, dati.giorno, adesso);
      await togliDalCarrello(tx, utenteId, quote);
      await diventaSostenitore(tx, utenteId);
      await registra(tx, utenteId, "donazione", donazione.id, "stato", null, "confermata: pagamento con carta");
      return { nuova: true, donazione: await tx.donazione.findUniqueOrThrow({ where: { id: donazione.id }, include: CON_SOSTENITORE }) };
    });
  }

  // L'amministratore ha visto il bonifico sul conto (AMM-04 AC-10). false se non era dichiarata.
  conferma(id: string, autoreId: string, adesso: Date): Promise<boolean> {
    return this.prisma.$transaction(async (tx) => {
      const { count } = await tx.donazione.updateMany({ where: { id, stato: "dichiarata" }, data: { stato: "confermata", confermata_il: adesso } });
      if (count) await registra(tx, autoreId, "donazione", id, "stato", "dichiarata", "confermata: bonifico visto sul conto");
      return count > 0;
    });
  }

  // Annullare una donazione non la cancella: resta con il motivo, e le richieste tornano aperte (FR-DON-02).
  // "in_corso" se l'aiuto è già partito o il credito è già stato usato e consegnato.
  annulla(id: string, motivo: string, autoreId: string): Promise<"annullata" | "non_annullabile" | "in_corso"> {
    return this.prisma
      .$transaction(async (tx) => {
        const prima = await tx.donazione.findUniqueOrThrow({ where: { id }, include: { crediti_solidali: true } });
        const { count } = await tx.donazione.updateMany({ where: { id, stato: { in: ["impegno", "dichiarata"] } }, data: { stato: "annullata", motivo_annullamento: motivo } });
        if (count === 0) return "non_annullabile" as const;
        if (prima.stato === "dichiarata") {
          // Le quote si leggono adesso: una consegna registrata nello stesso momento le ha già collegate.
          for (const quota of await tx.quotaDonazione.findMany({ where: { donazione_id: id } })) if (!(await riapri(tx, quota, autoreId))) throw new AiutoInCorso();
        }
        for (const credito of prima.crediti_solidali) {
          await tx.creditoSolidale.delete({ where: { id: credito.id } });
          await registra(tx, autoreId, "credito_solidale", credito.id, "eliminazione", credito.stato, null);
        }
        await tx.segnalazione.updateMany({ where: { tabella: "donazione", record_id: id, stato: "aperta" }, data: { stato: "chiusa", chiusa_il: new Date() } });
        await registra(tx, autoreId, "donazione", id, "stato", prima.stato, "annullata");
        await registra(tx, autoreId, "donazione", id, "motivo_annullamento", null, motivo);
        return "annullata" as const;
      })
      .catch((errore: unknown) => {
        if (errore instanceof AiutoInCorso) return "in_corso" as const;
        throw errore;
      });
  }

  async elenca(filtri: FiltriDonazioni, pagina: number, dimensione: number) {
    const where: Prisma.DonazioneWhereInput = {
      stato: filtri.stato,
      ...(filtri.categoriaId ? { quote: { some: await this.delTipo(filtri.categoriaId) } } : {}),
      ...(filtri.utenteId ? { sostenitore: { utente_id: filtri.utenteId } } : {}),
      pagata_il: fraIstanti(filtri.dal, filtri.al),
      ...(filtri.anno ? { pagata_il: { gte: new Date(Date.UTC(filtri.anno, 0, 1)), lt: new Date(Date.UTC(filtri.anno + 1, 0, 1)) } } : {}),
    };
    const [totale, righe] = await this.prisma.$transaction([
      this.prisma.donazione.count({ where }),
      this.prisma.donazione.findMany({ where, include: CON_SOSTENITORE, orderBy: [{ pagata_il: "desc" }, { id: "desc" }], skip: (pagina - 1) * dimensione, take: dimensione }),
    ]);
    return { totale, righe };
  }

  // Il tipo di aiuto di una voce: la voce fissa in attesa, la richiesta, la consegna o l'adozione rinnovata.
  // Le adozioni dei padrini storici non hanno una richiesta: contano per i tipi segnati come adozione.
  private async delTipo(id: string): Promise<Prisma.QuotaDonazioneWhereInput> {
    const adozione = (await this.prisma.categoria.count({ where: { id, adozione: true } })) > 0;
    return {
      OR: [
        { categoria_id: id },
        { richiesta: { categoria_id: id } },
        { intervento: { categoria_id: id } },
        { annualita_adozione: { adozione: { richiesta: { categoria_id: id } } } },
        ...(adozione ? [{ annualita_adozione: { adozione: { richiesta_id: null } } }] : []),
      ],
    };
  }

  async quietanza(donazioneId: string, lettoreId: string): Promise<string | null> {
    const riga = await this.prisma.quietanza.findUnique({ where: { donazione_id: donazioneId } });
    if (riga) await registra(this.prisma, lettoreId, "quietanza", riga.id, "accesso", null, "file letto"); // dato sensibile (NFR-08)
    return riga?.percorso_file ?? null;
  }

  daRicordare(creatiPrimaDi: Date): Promise<DonazioneConSostenitore[]> {
    return this.prisma.donazione.findMany({ where: { stato: "impegno", promemoria_il: null, creato_il: { lte: creatiPrimaDi } }, include: CON_SOSTENITORE, orderBy: { creato_il: "asc" } });
  }

  // true solo per chi segna per primo: il promemoria parte una volta sola.
  async segnaPromemoria(id: string, adesso: Date): Promise<boolean> {
    return (await this.prisma.donazione.updateMany({ where: { id, stato: "impegno", promemoria_il: null }, data: { promemoria_il: adesso } })).count > 0;
  }

  daFarDecadere(creatiPrimaDi: Date): Promise<DonazioneConSostenitore[]> {
    return this.prisma.donazione.findMany({ where: { stato: "impegno", creato_il: { lte: creatiPrimaDi } }, include: CON_SOSTENITORE, orderBy: { creato_il: "asc" } });
  }

  // L'impegno si chiude e il contenuto torna nei preferiti: dopo 30 giorni, o se lo annulla chi l'ha preso
  // (SOS-05 AC-03, AC-08). false se nel frattempo è arrivato il pagamento.
  chiudiImpegno(donazione: DonazioneConSostenitore, motivo: string, autoreId?: string): Promise<boolean> {
    return this.prisma.$transaction(async (tx) => {
      const { count } = await tx.donazione.updateMany({ where: { id: donazione.id, stato: "impegno" }, data: { stato: "annullata", motivo_annullamento: motivo } });
      const utente_id = donazione.sostenitore.utente_id;
      if (count === 0) return false;
      const voci = donazione.quote.filter((q) => q.richiesta_id || q.categoria_id).map((q) => ({ utente_id, richiesta_id: q.richiesta_id, categoria_id: q.categoria_id }));
      if (utente_id) await tx.preferito.createMany({ data: voci, skipDuplicates: true });
      if (autoreId) await registra(tx, autoreId, "donazione", donazione.id, "stato", "impegno", "annullata");
      return true;
    });
  }
}

type Tx = Prisma.TransactionClient;
type Quota = Prisma.QuotaDonazioneUncheckedCreateWithoutDonazioneInput;

// Le voci scelte diventano quote, con i prezzi del server e solo se si possono ancora pagare.
async function prepara(tx: Tx, sostenitoreId: string, voci: VoceDaPagare[]): Promise<{ quote: Quota[]; perCausale: VoceCausale[] } | "non_disponibile" | "gia_in_attesa"> {
  const quote: Quota[] = [];
  const perCausale: VoceCausale[] = [];
  const inAttesa = { donazione: { sostenitore_id: sostenitoreId, stato: "impegno" as const } };
  for (const voce of voci) {
    if ("richiestaId" in voce) {
      const r = await tx.richiesta.findUniqueOrThrow({ where: { id: voce.richiestaId }, include: { categoria: true, ...BENEFICIARIO } });
      if (r.stato !== "aperta") return "non_disponibile";
      if (await tx.quotaDonazione.count({ where: { richiesta_id: r.id, ...inAttesa } })) return "gia_in_attesa";
      quote.push({ richiesta_id: r.id, capitolo_id: r.categoria.capitolo_id, importo_centesimi: r.costo_centesimi });
      perCausale.push({ adozione: r.categoria.adozione, codiceBambino: r.bambino?.codice ?? null, codiceRichiesta: r.codice, categoria: r.categoria.nome });
    } else if ("categoriaId" in voce) {
      const c = await tx.categoria.findUniqueOrThrow({ where: { id: voce.categoriaId } });
      quote.push({ categoria_id: c.id, capitolo_id: c.capitolo_id, importo_centesimi: voce.importoCentesimi });
      perCausale.push({ adozione: false, codiceBambino: null, codiceRichiesta: null, categoria: c.nome });
    } else {
      const a = await tx.annualitaAdozione.findFirst({
        where: { id: voce.annualitaId, stato: { not: "pagata" }, adozione: { stato: "attiva", sostenitore_id: sostenitoreId } },
        include: { adozione: { include: { ...BENEFICIARIO, richiesta: { include: { categoria: true } } } } },
      });
      if (!a) return "non_disponibile";
      if (await tx.quotaDonazione.count({ where: { annualita_adozione_id: a.id, ...inAttesa } })) return "gia_in_attesa";
      // I padrini storici non hanno una richiesta di origine: l'adozione è quella scolastica.
      const capitoloId = a.adozione.richiesta?.categoria.capitolo_id ?? (await capitolo(tx, "Adozioni scolastiche"));
      quote.push({ annualita_adozione_id: a.id, capitolo_id: capitoloId, importo_centesimi: a.importo_centesimi });
      perCausale.push({ adozione: true, codiceBambino: a.adozione.bambino.codice, codiceRichiesta: null, categoria: "Adozione" });
    }
  }
  return { quote, perCausale };
}

// La quota di una voce già pagata con la carta: se nel frattempo è sparita, i soldi restano in cassa.
async function quotaPagata(tx: Tx, { tipo, id, importo }: VoceCarta, sostenitoreId: string): Promise<Quota> {
  if (tipo === "richiesta") {
    const r = await tx.richiesta.findUnique({ where: { id }, include: { categoria: true } });
    if (r) return { richiesta_id: id, capitolo_id: r.categoria.capitolo_id, importo_centesimi: importo };
  } else if (tipo === "categoria") {
    const c = await tx.categoria.findUnique({ where: { id } });
    if (c) return { categoria_id: id, capitolo_id: c.capitolo_id, importo_centesimi: importo };
  } else {
    const a = await tx.annualitaAdozione.findFirst({ where: { id, adozione: { sostenitore_id: sostenitoreId } }, include: { adozione: { include: { richiesta: { include: { categoria: true } } } } } });
    if (a) return { annualita_adozione_id: id, capitolo_id: a.adozione.richiesta?.categoria.capitolo_id ?? (await capitolo(tx, "Adozioni scolastiche")), importo_centesimi: importo };
  }
  return { capitolo_id: await capitolo(tx, CAPITOLO_CASSA), importo_centesimi: importo };
}

type DonazionePagata = Prisma.DonazioneGetPayload<{ include: { quote: { include: { richiesta: true } } } }>;

// Chi paga per primo sostiene la richiesta; per ognuna già sostenuta da altri nasce un credito (FR-CAR-01, FR-CAR-02).
async function assegna(tx: Tx, donazione: DonazionePagata, giorno: Date, adesso: Date): Promise<void> {
  // Sempre nello stesso ordine: due bonifici con le stesse richieste non si bloccano a vicenda.
  const conRichiesta = donazione.quote.filter((q) => q.richiesta).sort((a, b) => ordine(a.richiesta!).localeCompare(ordine(b.richiesta!)));
  const perse: typeof conRichiesta = [];
  for (const quota of conRichiesta) {
    const sostegno = await sostieni(tx, quota.richiesta_id!, donazione.sostenitore_id, giorno);
    if (sostegno) await tx.quotaDonazione.update({ where: { id: quota.id }, data: sostegno });
    else perse.push(quota);
  }
  const mesi = perse.length ? (await leggiImpostazioni(tx)).creditoMesi : 0;
  for (const quota of perse) {
    // Un credito per ogni richiesta già sostenuta da altri, con il suo tipo e il suo importo (FR-CAR-02).
    await tx.quotaDonazione.update({ where: { id: quota.id }, data: { richiesta_id: null } });
    await tx.creditoSolidale.create({ data: { donazione_id: donazione.id, quota_donazione_id: quota.id, categoria_id: quota.richiesta!.categoria_id, importo_centesimi: quota.importo_centesimi, scade_il: scadenzaCredito(adesso, mesi) } });
  }

  for (const quota of donazione.quote.filter((q) => q.annualita_adozione_id)) {
    const { count: pagata } = await tx.annualitaAdozione.updateMany({ where: { id: quota.annualita_adozione_id!, stato: { not: "pagata" }, adozione: { stato: "attiva" } }, data: { stato: "pagata" } });
    if (!pagata) {
      await tx.quotaDonazione.update({ where: { id: quota.id }, data: { annualita_adozione_id: null } });
      await segnala(tx, "rinnovo_da_verificare", "Rinnovo pagato per un anno già pagato o per un'adozione chiusa: decidi la destinazione.", donazione.id);
    }
  }
}

// Chi ha diritto alla detrazione; "altro" se non è chi dona (FR-FIS-01).
function aventeDiritto(chi: Sostenitore) {
  return chi.avente_diritto_cf !== null
    ? { altro: true, nome: chi.avente_diritto_nome, cognome: chi.avente_diritto_cognome, codiceFiscale: chi.avente_diritto_cf }
    : { altro: false, nome: chi.nome, cognome: chi.cognome, codiceFiscale: chi.codice_fiscale };
}

// Quello che è stato scelto o pagato non serve più nel carrello.
async function togliDalCarrello(tx: Tx, utenteId: string, quote: Quota[]): Promise<void> {
  const richieste = quote.flatMap((q) => q.richiesta_id ?? []);
  const categorie = quote.flatMap((q) => q.categoria_id ?? []);
  await tx.carrello.deleteMany({ where: { utente_id: utenteId, OR: [{ richiesta_id: { in: richieste } }, { categoria_id: { in: categorie } }] } });
}

class AiutoInCorso extends Error {}
const ordine = (r: { bambino_id: string | null; id: string }) => `${r.bambino_id ?? ""}/${r.id}`;

// Con la prima donazione il simpatizzante diventa sostenitore (FR-REG-04).
export async function diventaSostenitore(tx: Prisma.TransactionClient, utenteId: string): Promise<void> {
  await tx.ruoloUtente.createMany({ data: [{ utente_id: utenteId, ruolo: "sostenitore" }], skipDuplicates: true });
  await tx.ruoloUtente.deleteMany({ where: { utente_id: utenteId, ruolo: "simpatizzante" } });
}
