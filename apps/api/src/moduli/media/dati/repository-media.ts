import { Injectable } from "@nestjs/common";
import { PrismaService } from "../../../comune/database/prisma.service";
import { GIORNO } from "../../../comune/orologio/orologio";
import { comeModulo } from "../../famiglie/dati/repository-famiglie";
import { consensiEffettivi, moduloCorrente } from "../../famiglie/dominio/consensi";
import { togliProva } from "../../interventi/dati/repository-interventi";
import { percorsiPossibili as percorsiFotoCategoria } from "../../catalogo/dominio/vetrina-categoria";
import { percorsiPossibili } from "../../notizie/dominio/foto-notizia";
import { ChiGuarda, ConsensiFamiglia, FotoDaVedere, LivelloVisibile } from "../dominio/visibilita";
import { type AzioneContenuto, togliContenuto } from "./togli-contenuto";

// Di chi è un contenuto: di un bambino oppure di una famiglia (cap. 12), con i consensi della famiglia.
export interface Beneficiario {
  chi: { bambino_id: string } | { famiglia_id: string };
  consensi: ConsensiFamiglia;
}

export type TipoContenuto = "foto" | "notizia" | "pagella";

export interface FotoLetta {
  percorso: string;
  bambinoId: string | null;
  interventoId: string | null; // valorizzato se è una prova di realizzazione
  creatoIl: Date;
  tipo: string;
  autoreId: string;
  foto: Omit<FotoDaVedere, "sua">;
  consensi: ConsensiFamiglia;
}

// Accesso ai dati delle foto (cap. 12.4 e 13): solo query e registro, nessuna regola di visibilità.
@Injectable()
export class RepositoryMedia {
  constructor(private readonly prisma: PrismaService) {}

  // I consensi sono quelli della famiglia del bambino, come risultano dal modulo più recente.
  async trovaFoto(id: string): Promise<FotoLetta | null> {
    const riga = await this.prisma.contenuto.findUnique({
      where: { id },
      include: { bambino: { include: { famiglia: { include: { moduli_consenso: true } } } }, famiglia: { include: { moduli_consenso: true } }, prova: { select: { intervento_id: true } } },
    });
    const famiglia = riga?.bambino?.famiglia ?? riga?.famiglia;
    if (!riga?.percorso_file || !famiglia) return null;
    const consensi = consensiEffettivi(moduloCorrente(famiglia.moduli_consenso.map(comeModulo)));
    return {
      percorso: riga.percorso_file,
      bambinoId: riga.bambino_id,
      interventoId: riga.prova?.intervento_id ?? null,
      creatoIl: riga.creato_il,
      tipo: riga.tipo,
      autoreId: riga.autore_id,
      foto: { visibilita: riga.visibilita, nascosta: riga.nascosto },
      consensi: { padrino: consensi.padrino, pubblicazione: consensi.pubblicazione },
    };
  }

  // La foto di una notizia: la vede chiunque sia entrato finché la notizia si vede, poi solo l'amministratore (FR-INF-01).
  async trovaFotoNotizia(id: string, chiId: string, oggi: Date): Promise<string | null> {
    const notizia = await this.prisma.notizia.findFirst({ where: { percorso_foto: { in: percorsiPossibili(id) } }, select: { percorso_foto: true, fine_il: true } });
    if (!notizia) return null;
    const visibile = !notizia.fine_il || notizia.fine_il >= oggi || (await this.prisma.ruoloUtente.count({ where: { utente_id: chiId, ruolo: "amministratore" } })) > 0;
    return visibile ? notizia.percorso_foto : null;
  }

  // La foto di una categoria è generale: la vede chiunque sia entrato, anche nella cartolina di un aiuto già donato (FR-CAT-02).
  async trovaFotoCategoria(id: string): Promise<string | null> {
    const categoria = await this.prisma.categoria.findFirst({ where: { percorso_foto: { in: percorsiFotoCategoria(id) } }, select: { percorso_foto: true } });
    return categoria?.percorso_foto ?? null;
  }

  // Ruoli e permessi si leggono dal database a ogni richiesta, così una revoca vale subito.
  // "finoA" è valorizzato solo se l'adozione è chiusa: da quel momento non si vede più nulla di nuovo (FR-ADO-03).
  async caricaChi(utenteId: string, bambinoId: string | null): Promise<ChiGuarda & { finoA: Date | null }> {
    const [ruoli, permessi, adozioni] = await Promise.all([
      this.prisma.ruoloUtente.findMany({ where: { utente_id: utenteId }, select: { ruolo: true } }),
      this.prisma.permessoVolontario.findMany({ where: { utente_id: utenteId }, select: { azione: true } }),
      bambinoId ? this.prisma.adozione.findMany({ where: { bambino_id: bambinoId, sostenitore: { utente_id: utenteId } }, select: { stato: true, fine: true }, orderBy: { fine: "desc" } }) : [],
    ]);
    const attiva = adozioni.some((a) => a.stato === "attiva");
    const fine = attiva ? null : adozioni[0]?.fine;
    return {
      ruoli: ruoli.map((riga) => riga.ruolo),
      aggiornaSchede: permessi.some((p) => p.azione === "aggiorna_schede"),
      preparaRichieste: permessi.some((p) => p.azione === "prepara_richieste"),
      padrinoDelBambino: adozioni.length > 0,
      finoA: fine ? new Date(fine.getTime() + GIORNO) : null, // il giorno della chiusura è compreso
    };
  }

  // Le prove le vede solo chi ha finanziato quell'intervento (FR-VIS-01).
  async haFinanziato(utenteId: string, interventoId: string): Promise<boolean> {
    return (await this.prisma.quotaDonazione.count({ where: { intervento_id: interventoId, donazione: { stato: { in: ["dichiarata", "confermata"] }, sostenitore: { utente_id: utenteId } } } })) > 0;
  }

  // Il bambino con il suo codice BAM-, e i consensi della famiglia.
  async trovaBambino(codice: string): Promise<{ id: string; consensi: ConsensiFamiglia } | null> {
    const riga = await this.prisma.bambino.findUnique({
      where: { codice },
      include: { famiglia: { include: { moduli_consenso: true } } },
    });
    if (!riga) return null;
    const consensi = consensiEffettivi(moduloCorrente(riga.famiglia.moduli_consenso.map(comeModulo)));
    return { id: riga.id, consensi: { padrino: consensi.padrino, pubblicazione: consensi.pubblicazione } };
  }

  async trovaFamiglia(id: string): Promise<Beneficiario | null> {
    const riga = await this.prisma.famiglia.findUnique({ where: { id }, include: { moduli_consenso: true } });
    if (!riga) return null;
    const consensi = consensiEffettivi(moduloCorrente(riga.moduli_consenso.map(comeModulo)));
    return { chi: { famiglia_id: id }, consensi: { padrino: consensi.padrino, pubblicazione: consensi.pubblicazione } };
  }

  // Nasconde o elimina un contenuto. false se non c'è; il percorso è quello del file, da eliminare dal disco.
  togli(id: string, azione: AzioneContenuto, autoreId: string): Promise<{ percorso: string | null } | false> {
    return this.prisma.$transaction(async (tx) => {
      const contenuto = await tx.contenuto.findUnique({ where: { id }, include: { prova: { select: { intervento_id: true } } } });
      if (!contenuto) return false;
      if (contenuto.prova) return (await togliProva(tx, contenuto.prova.intervento_id, id, azione, autoreId)) !== null && { percorso: contenuto.percorso_file };
      await togliContenuto(tx, contenuto, azione, autoreId);
      return { percorso: contenuto.percorso_file };
    });
  }

  // Il filtro di visibilità va nel database, così la paginazione conta solo le foto che si vedono.
  async elencaContenuti(beneficiario: Beneficiario["chi"], chiId: string, tipo: TipoContenuto, livelli: LivelloVisibile[], pagina: number, dimensione: number, finoA: Date | null = null, conProve = true) {
    const where = {
      ...(conProve ? {} : { prova_id: null }),
      ...(finoA ? { creato_il: { lt: finoA } } : {}),
      ...beneficiario,
      tipo,
      OR: livelli.map((l) => ({ visibilita: l.visibilita, ...(l.nascosta !== "qualsiasi" && { nascosto: l.nascosta }), ...(l.soloSue && { autore_id: chiId }) })),
    };
    const [righe, totale] = await Promise.all([
      this.prisma.contenuto.findMany({
        where,
        orderBy: [{ ordine: "asc" }, { creato_il: "asc" }],
        skip: (pagina - 1) * dimensione,
        take: dimensione,
      }),
      this.prisma.contenuto.count({ where }),
    ]);
    return { righe, totale };
  }

  // Una notizia non ha file: il testo della referente va nel campo riservato, e la notizia è sempre riservata al padrino.
  async creaNotizia(dati: { bambinoId: string; testo: string; autoreId: string }) {
    return this.prisma.contenuto.create({
      data: {
        bambino_id: dati.bambinoId,
        tipo: "notizia",
        visibilita: "riservata",
        testo_referente: dati.testo,
        autore_id: dati.autoreId,
      },
    });
  }

  // Foto o pagella: un file sul volume, con il suo livello di visibilità.
  async creaFile(dati: { tipo: "foto" | "pagella"; beneficiario: Beneficiario["chi"]; visibilita: "pubblica" | "riservata"; percorso: string; autoreId: string }) {
    return this.prisma.contenuto.create({
      data: {
        ...dati.beneficiario,
        tipo: dati.tipo,
        visibilita: dati.visibilita,
        percorso_file: dati.percorso,
        autore_id: dati.autoreId,
      },
    });
  }

  // Ogni link richiesto, ogni lettura del file e ogni caricamento finiscono nel registro (NFR-08: chi, quando, cosa).
  // Chi guarda può essere un ospite, che sta in un'altra tabella.
  async registra(chiId: string, fotoId: string, campo: "accesso" | "creazione", valore: string, tabella = "contenuto"): Promise<void> {
    const ospite = (await this.prisma.ospite.count({ where: { id: chiId } })) > 0;
    await this.prisma.registroModifiche.create({
      data: { ...(ospite ? { ospite_id: chiId } : { utente_id: chiId }), tabella, record_id: fotoId, campo, valore_nuovo: valore },
    });
  }
}
