import { randomUUID } from "node:crypto";
import { emailDi } from "../dati/repository-sostenitori";
import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException, ServiceUnavailableException } from "@nestjs/common";
import type { StatoDonazione } from "@prisma/client";
import { ArchivioFile } from "../../../comune/archivio/archivio-file";
import { ErroreValidazione } from "../../../comune/errori/errore-validazione";
import { Orologio } from "../../../comune/orologio/orologio";
import type { Identita } from "../../../comune/sicurezza/identita";
import { riconosciTipoScansione, tipoDaPercorso } from "../../famiglie/dominio/scansione";
import { oggiInItalia } from "../../famiglie/dominio/uscita";
import { RepositoryImpostazioni } from "../../impostazioni/dati/repository-impostazioni";
import { type EmailDaInviare, InvioEmail } from "../../notifiche/applicazione/invio-email";
import { RepositoryCarrello } from "../../richieste/dati/repository-carrello";
import { erroreImporto, leggiVoce } from "../../richieste/dominio/carrello";
import { type DonazioneConSostenitore, RepositoryDonazioni, type VoceDaPagare } from "../dati/repository-donazioni";
import { CAPITOLO_CASSA } from "../dati/sostegno";
import { decadeIl, erroreDataBonifico, MOTIVO_ANNULLATA_DA_CHI_DONA } from "../dominio/impegni";
import { AvvisiPreferiti } from "./avvisi-preferiti";
import { ImpostazioniDonazioni } from "./impostazioni-donazioni";
import * as modelli from "./modelli-email";
import { nomeQuota } from "./voci";

export interface VoceCheckout {
  voce: string;
  importoCentesimi?: number;
}

// Donare con bonifico (SOS-05): impegno, quietanza, annullamento. La carta è in servizio-carta.ts.
@Injectable()
export class ServizioDonazioni {
  constructor(
    private readonly repository: RepositoryDonazioni,
    private readonly carrello: RepositoryCarrello,
    private readonly archivio: ArchivioFile,
    private readonly email: InvioEmail,
    private readonly impostazioni: ImpostazioniDonazioni,
    private readonly regole: RepositoryImpostazioni,
    private readonly orologio: Orologio,
    private readonly avvisi: AvvisiPreferiti,
  ) {}

  get conto() {
    return this.impostazioni.iban ? { iban: this.impostazioni.iban, intestatario: this.impostazioni.intestatario } : null;
  }

  // I controlli prima di pagare, uguali per bonifico e carta.
  async leggiVoci(voci: VoceCheckout[], regolaAccettata: boolean): Promise<VoceDaPagare[]> {
    if (!regolaAccettata) throw new ErroreValidazione([{ campo: "regolaAccettata", messaggio: "Per donare leggi e accetta “Come funziona la tua donazione”." }]);
    if (new Set(voci.map((v) => v.voce)).size !== voci.length) throw new BadRequestException("La stessa voce compare due volte.");
    const daPagare: VoceDaPagare[] = [];
    for (const voce of voci) daPagare.push(await this.controlla(voce));
    return daPagare;
  }

  async creaImpegno(utenteId: string, daPagare: VoceDaPagare[], chiave: string | null) {
    const conto = this.conto;
    if (!conto) throw new ServiceUnavailableException("Il bonifico non è ancora attivo: riprova più avanti.");
    const risultato = await this.repository.creaImpegno(utenteId, daPagare, chiave, this.orologio.adesso());
    if (risultato.esito === "non_disponibile") throw new ConflictException("Una delle voci non è più disponibile: aggiorna la pagina.");
    if (risultato.esito === "gia_in_attesa") throw new ConflictException("Hai già un bonifico in attesa per questa voce: lo trovi nelle tue donazioni.");
    if (!("donazione" in risultato)) throw new ConflictException("Voce non disponibile.");
    if (risultato.esito === "creato") {
      const { donazione } = risultato;
      const completa = (await this.repository.trova(donazione.id))!;
      const testo = modelli.istruzioniBonifico(nomeDi(completa), conto, donazione.importo_centesimi, donazione.causale!, donazione.quote.map(nomeQuota), decadeIl(donazione.creato_il, (await this.regole.leggi()).bonificoDecadenza), this.link(donazione.id));
      await this.email.invia({ indirizzo: emailDi(completa.sostenitore), destinatario: { sostenitoreId: donazione.sostenitore_id }, ...testo });
    }
    return risultato.donazione;
  }

  async caricaQuietanza(id: string, chi: Identita, file: Buffer, importoCentesimi: number, data: string) {
    const donazione = await this.trova(id);
    if (donazione.sostenitore.utente_id !== chi.id) throw new ForbiddenException("Questo bonifico non è tuo.");
    if (donazione.stato !== "impegno") throw giaCaricata();
    const adesso = this.controllaData(data);
    const tipo = riconosciTipoScansione(file);
    if (!tipo) throw new BadRequestException("La quietanza deve essere un PDF, un JPG o un PNG.");
    const percorso = await this.archivio.salva(`quietanze/${randomUUID()}.${tipo.estensione}`, file);
    let esito;
    try {
      esito = await this.repository.registraPagamento(id, chi.id, { percorso, importoCentesimi, giorno: new Date(data) }, adesso);
    } catch (problema) {
      await this.archivio.elimina(percorso);
      throw problema;
    }
    if (esito.esito === "non_in_attesa") {
      await this.archivio.elimina(percorso);
      throw giaCaricata();
    }
    await this.email.invia(ringraziamento(esito.donazione, this.impostazioni.urlApp));
    await this.avvisi.sostenute(esito.donazione.quote.map((q) => q.richiesta_id), esito.donazione.sostenitore_id);
    return esito.donazione;
  }

  // L'amministratore ha visto il bonifico sul conto e la quietanza manca: vale come la quietanza (SOS-05 AC-09).
  async pagamentoRicevuto(id: string, importoCentesimi: number, data: string, autoreId: string) {
    await this.trova(id);
    const adesso = this.controllaData(data);
    const esito = await this.repository.registraPagamento(id, autoreId, { percorso: null, importoCentesimi, giorno: new Date(data) }, adesso);
    if (esito.esito === "non_in_attesa") throw new ConflictException("Il pagamento è già registrato, o la donazione non è più in attesa.");
    await this.email.invia(ringraziamento(esito.donazione, this.impostazioni.urlApp));
    await this.avvisi.sostenute(esito.donazione.quote.map((q) => q.richiesta_id), esito.donazione.sostenitore_id);
    return esito.donazione;
  }

  // Chi ha scelto il bonifico ci ripensa prima di farlo (SOS-05 AC-08).
  async annullaMia(id: string, chi: Identita) {
    const donazione = await this.mia(id, chi);
    if (!(await this.repository.chiudiImpegno(donazione, MOTIVO_ANNULLATA_DA_CHI_DONA, chi.id))) throw new ConflictException("Il pagamento è già registrato, o la donazione è già annullata: per cambiarla scrivi all'associazione.");
    return this.trova(id);
  }

  private controllaData(data: string): Date {
    const adesso = this.orologio.adesso();
    const errore = erroreDataBonifico(data, oggiInItalia(adesso));
    if (errore) throw new ErroreValidazione([{ campo: "data", messaggio: errore }]);
    return adesso;
  }

  // La quietanza è un dato sensibile: la apre chi l'ha caricata o l'amministratore (FR-RUO-02).
  async leggiQuietanza(id: string, chi: Identita) {
    const donazione = await this.trova(id);
    if (donazione.sostenitore.utente_id !== chi.id && !chi.ruoli.includes("amministratore")) throw new ForbiddenException("Questa quietanza non è tua.");
    const percorso = await this.repository.quietanza(id, chi.id);
    const tipo = percorso && tipoDaPercorso(percorso);
    if (!percorso || !tipo) throw new NotFoundException("Quietanza non trovata.");
    return { contenuto: await this.archivio.leggi(percorso), tipo };
  }

  async mia(id: string, chi: Identita) {
    const donazione = await this.trova(id);
    if (donazione.sostenitore.utente_id !== chi.id) throw new ForbiddenException("Questa donazione non è tua.");
    return donazione;
  }

  elenca(filtri: { stato?: StatoDonazione; utenteId?: string; anno?: number }, pagina: number, dimensione: number) {
    return this.repository.elenca(filtri, pagina, dimensione);
  }

  async conferma(id: string, autoreId: string) {
    await this.trova(id);
    if (!(await this.repository.conferma(id, autoreId, this.orologio.adesso()))) throw new ConflictException("Si conferma solo una donazione dichiarata.");
    return this.trova(id);
  }

  async annulla(id: string, motivo: string, autoreId: string) {
    await this.trova(id);
    const esito = await this.repository.annulla(id, motivo.trim(), autoreId);
    if (esito === "non_annullabile") throw new ConflictException("Si annulla solo una donazione in attesa o dichiarata.");
    if (esito === "in_corso") throw new ConflictException("L'aiuto è già partito o l'adozione è già stata rinnovata: la donazione non si può annullare da qui.");
    return this.trova(id);
  }

  private async trova(id: string) {
    const donazione = await this.repository.trova(id);
    if (!donazione) throw new NotFoundException("Donazione non trovata.");
    return donazione;
  }

  // Prezzi e disponibilità li decide il server, come nel carrello.
  private async controlla({ voce: testo, importoCentesimi }: VoceCheckout): Promise<VoceDaPagare> {
    const voce = leggiVoce(testo);
    if (!voce) throw new BadRequestException("Una delle voci non è valida.");
    if ("codice" in voce) {
      const richiesta = await this.carrello.richiesta(voce.codice);
      if (!richiesta) throw new NotFoundException("Richiesta non trovata.");
      if (richiesta.stato !== "aperta") throw new ConflictException(`La richiesta ${voce.codice} è già stata sostenuta o non è più disponibile.`);
      return { richiestaId: richiesta.id };
    }
    const categoria = await this.carrello.voceFissa(voce.categoriaId);
    if (!categoria) throw new ConflictException("Una delle voci non è più in vetrina.");
    const errore = erroreImporto(categoria.costo_listino_centesimi, importoCentesimi);
    if (errore) throw new ErroreValidazione([{ campo: "importoCentesimi", messaggio: errore }]);
    return { categoriaId: categoria.id, importoCentesimi: importoCentesimi! };
  }

  private link(id: string): string {
    return `${this.impostazioni.urlApp}/donazioni/${id}`;
  }
}

const giaCaricata = () => new ConflictException("La quietanza è già stata caricata, o la donazione non è più in attesa.");
export const nomeDi = (d: { sostenitore: { nome: string | null; ragione_sociale: string | null } }) => d.sostenitore.nome ?? d.sostenitore.ragione_sociale ?? "";

// Conferma e ringraziamento, uguali per bonifico e carta (FR-RING-01).
export function ringraziamento(d: DonazioneConSostenitore, urlApp: string): EmailDaInviare {
  const senzaDestinazione = d.quote.filter((q) => !q.richiesta && !q.annualita_adozione && !q.categoria && q.capitolo.nome !== CAPITOLO_CASSA);
  const crediti = d.crediti_solidali.map((c) => ({ importo: c.importo_centesimi, categoria: c.categoria.nome, scade: c.scade_il }));
  const voci = d.quote.filter((q) => !senzaDestinazione.includes(q)).map(nomeQuota);
  const testo = modelli.confermaDonazione(nomeDi(d), d.importo_centesimi, voci, crediti, senzaDestinazione.length > crediti.length, `${urlApp}/donazioni/${d.id}`);
  return { indirizzo: emailDi(d.sostenitore), destinatario: { sostenitoreId: d.sostenitore_id }, ...testo };
}
