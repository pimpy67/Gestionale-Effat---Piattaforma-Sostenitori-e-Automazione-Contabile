import { randomUUID } from "node:crypto";
import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { ArchivioFile } from "../../../comune/archivio/archivio-file";
import { oggiInItalia } from "../../famiglie/dominio/uscita";
import { riconosciTipoScansione, tipoDaPercorso, TipoScansione } from "../../famiglie/dominio/scansione";
import { type Beneficiario, RepositoryMedia, TipoContenuto } from "../dati/repository-media";
import type { AzioneContenuto } from "../dati/togli-contenuto";
import { type DatiPagella, erroreData, errorePagella } from "../dominio/pagella";
import { DURATA_LINK_MS, firma, verificaFirma } from "../dominio/firma";
import { type ConsensiFamiglia, livelliVisibili, puoVedere, TUTTI_I_LIVELLI } from "../dominio/visibilita";

export interface LinkFirmato {
  url: string;
  scadeAlle: string;
}

export type VisibilitaFoto = "pubblica" | "riservata";

// Le foto non hanno mai un indirizzo fisso: si ottengono con un link firmato che scade dopo 10 minuti (NFR-08).
@Injectable()
export class ServizioMedia {
  private readonly chiave: string;

  constructor(
    private readonly repository: RepositoryMedia,
    private readonly archivio: ArchivioFile,
    config: ConfigService,
  ) {
    this.chiave = config.getOrThrow<string>("CHIAVE_LINK_FIRMATI");
  }

  async linkFirmato(fotoId: string, chiId: string, adesso: Date): Promise<LinkFirmato> {
    const { tabella } = await this.verificaVisibilita(fotoId, chiId);
    const scadenza = adesso.getTime() + DURATA_LINK_MS;
    const sigla = firma(fotoId, chiId, scadenza, this.chiave);
    await this.repository.registra(chiId, fotoId, "accesso", "link richiesto", tabella);
    const query = new URLSearchParams({ chi: chiId, scadenza: String(scadenza), firma: sigla });
    return { url: `/api/v1/media/${fotoId}/file?${query.toString()}`, scadeAlle: new Date(scadenza).toISOString() };
  }

  // Il link vale solo se firma e scadenza tornano; poi la visibilità si ricontrolla, perché una revoca vale subito.
  async leggiFile(
    fotoId: string,
    chiId: string,
    scadenza: number,
    sigla: string,
    adesso: Date,
  ): Promise<{ contenuto: Buffer; tipo: TipoScansione }> {
    const esito = verificaFirma(fotoId, chiId, scadenza, sigla, this.chiave, adesso.getTime());
    if (esito === "scaduta") throw new ForbiddenException("Il link è scaduto: chiedine uno nuovo.");
    if (esito === "non_valida") throw new ForbiddenException("Il link non è valido.");
    const foto = await this.verificaVisibilita(fotoId, chiId);
    const tipo = tipoDaPercorso(foto.percorso);
    if (!tipo) throw new NotFoundException("Contenuto non trovato.");
    const contenuto = await this.archivio.leggi(foto.percorso);
    await this.repository.registra(chiId, fotoId, "accesso", "file letto", foto.tabella);
    return { contenuto, tipo };
  }

  // Elenco dei contenuti di un bambino (foto o notizie): lo vedono l'amministratore, il volontario abilitato e il padrino.
  // Le notizie sono sempre riservate: le vede solo chi vede le foto riservate. Chi non può vedere il bambino riceve "non trovato".
  async elencaContenuti(codice: string, chiId: string, tipo: TipoContenuto, pagina: number, dimensione: number, gestione = false) {
    const bambino = await this.trovaBambinoOFallisci(codice);
    const chi = await this.repository.caricaChi(chiId, bambino.id);
    const puoLeggere = chi.ruoli.includes("amministratore") || chi.padrinoDelBambino || (chi.ruoli.includes("volontario") && chi.aggiornaSchede);
    if (!puoLeggere) throw new NotFoundException("Bambino non trovato.");
    const tutti = gestione && chi.ruoli.includes("amministratore") ? TUTTI_I_LIVELLI : livelliVisibili(chi, bambino.consensi);
    // Notizie e pagelle sono sempre riservate al padrino: a loro si applica solo il livello riservato, e chi le ha caricate
    // non le rilegge (FR-FOTO-01 parla solo di foto).
    const livelli = tipo === "foto" ? tutti : tutti.filter((l) => l.visibilita === "riservata" && !l.soloSue);
    if (livelli.length === 0) return { items: [], page: pagina, pageSize: dimensione, totalItems: 0 };
    const { righe, totale } = await this.repository.elencaContenuti({ bambino_id: bambino.id }, chiId, tipo, livelli, pagina, dimensione, solo(chi) ? chi.finoA : null, !solo(chi)); // il padrino non vede gli altri aiuti ricevuti (FR-VIS-01)
    return { items: righe.map((r) => conConsenso(r, bambino.consensi)), page: pagina, pageSize: dimensione, totalItems: totale };
  }

  // Le foto di una famiglia, per esempio la casa da costruire: le gestisce solo l'amministratore, che vede anche quelle senza consenso
  // per poterle eliminare. L'immagine resta coperta finché manca il consenso (FR-CON-01).
  async elencaFotoFamiglia(famigliaId: string, chiId: string, pagina: number, dimensione: number) {
    const famiglia = await this.trovaFamigliaOFallisci(famigliaId);
    const { righe, totale } = await this.repository.elencaContenuti(famiglia.chi, chiId, "foto", TUTTI_I_LIVELLI, pagina, dimensione);
    return { items: righe.map((r) => conConsenso(r, famiglia.consensi)), page: pagina, pageSize: dimensione, totalItems: totale };
  }

  async caricaFotoFamiglia(famigliaId: string, contenuto: Buffer, visibilita: VisibilitaFoto, autoreId: string, data?: string) {
    const famiglia = await this.trovaFamigliaOFallisci(famigliaId);
    return this.salvaFile(famiglia, contenuto, "foto", visibilita, autoreId, data);
  }

  // L'amministratore nasconde, mostra di nuovo o elimina qualsiasi foto (FR-FOTO-01). Vale subito, anche per i link già dati.
  async togli(id: string, azione: AzioneContenuto, autoreId: string): Promise<void> {
    const esito = await this.repository.togli(id, azione, autoreId);
    if (!esito) throw new NotFoundException("Contenuto non trovato.");
    if (azione === "elimina" && esito.percorso) await this.archivio.elimina(esito.percorso);
  }

  // L'amministratore corregge la data di un contenuto e scrive i dati di una pagella (FR-FOTO-02).
  async modifica(id: string, cambi: { data?: string; pagella?: DatiPagella | null }, autoreId: string): Promise<void> {
    const oggi = oggiInItalia(new Date());
    const errore = (cambi.data !== undefined && erroreData(cambi.data, oggi)) || (cambi.pagella && errorePagella(cambi.pagella, oggi));
    if (errore) throw new BadRequestException(errore);
    const esito = await this.repository.modifica(id, cambi, autoreId);
    if (esito === "non_trovato") throw new NotFoundException("Contenuto non trovato.");
    if (esito === "non_pagella") throw new BadRequestException("Solo una pagella ha voti e trimestre.");
  }

  // Caricamento di una foto: l'amministratore, o il volontario con il permesso di aggiornare le schede.
  // Come per le scansioni: il tipo si riconosce dal contenuto, non dal nome; qui solo JPG e PNG.
  // Foto (JPG o PNG) o pagella (PDF, JPG o PNG): stessi controlli per il tipo, il permesso e l'archivio.
  async caricaFile(codice: string, contenuto: Buffer, tipoContenuto: "foto" | "pagella", visibilita: VisibilitaFoto, autoreId: string, data?: string) {
    const bambino = await this.trovaBambinoOFallisci(codice);
    const chi = await this.repository.caricaChi(autoreId, bambino.id);
    const puoCaricare = chi.ruoli.includes("amministratore") || (chi.ruoli.includes("volontario") && chi.aggiornaSchede);
    if (!puoCaricare) throw new ForbiddenException("Non hai il permesso di caricare contenuti.");
    return this.salvaFile({ chi: { bambino_id: bambino.id }, consensi: bambino.consensi }, contenuto, tipoContenuto, visibilita, autoreId, data);
  }

  private async salvaFile(beneficiario: Beneficiario, contenuto: Buffer, tipoContenuto: "foto" | "pagella", visibilita: VisibilitaFoto, autoreId: string, data?: string) {
    controllaData(data);
    const tipo = riconosciTipoScansione(contenuto);
    const ammessi = tipoContenuto === "foto" ? tipo?.estensione !== "pdf" : true;
    if (!tipo || !ammessi) {
      throw new BadRequestException(tipoContenuto === "foto" ? "La foto deve essere un JPG o un PNG." : "La pagella deve essere un PDF, un JPG o un PNG.");
    }
    const cartella = tipoContenuto === "foto" ? "foto" : "pagelle";
    const percorso = await this.archivio.salva(`${cartella}/${randomUUID()}.${tipo.estensione}`, contenuto);
    try {
      const riga = await this.repository.creaFile({ tipo: tipoContenuto, beneficiario: beneficiario.chi, visibilita, percorso, autoreId, data });
      await this.repository.registra(autoreId, riga.id, "creazione", `${tipoContenuto} caricata`);
      return conConsenso(riga, beneficiario.consensi);
    } catch (errore) {
      await this.archivio.elimina(percorso);
      throw errore;
    }
  }

  // Una notizia della referente, scritta da chi può aggiornare le schede (VOL-02).
  async scriviNotizia(codice: string, testo: string, autoreId: string, data?: string) {
    const bambino = await this.trovaBambinoOFallisci(codice);
    const chi = await this.repository.caricaChi(autoreId, bambino.id);
    const puoScrivere = chi.ruoli.includes("amministratore") || (chi.ruoli.includes("volontario") && chi.aggiornaSchede);
    if (!puoScrivere) throw new ForbiddenException("Non hai il permesso di aggiornare le schede.");
    controllaData(data);
    const riga = await this.repository.creaNotizia({ bambinoId: bambino.id, testo, autoreId, data });
    await this.repository.registra(autoreId, riga.id, "creazione", "notizia scritta");
    return conConsenso(riga, bambino.consensi);
  }

  private async trovaBambinoOFallisci(codice: string) {
    const bambino = await this.repository.trovaBambino(codice);
    if (!bambino) throw new NotFoundException("Bambino non trovato.");
    return bambino;
  }

  private async trovaFamigliaOFallisci(id: string) {
    const famiglia = await this.repository.trovaFamiglia(id);
    if (!famiglia) throw new NotFoundException("Famiglia non trovata.");
    return famiglia;
  }

  // Chi non può vedere la foto riceve "non trovato": così non si scopre che esiste.
  private async verificaVisibilita(fotoId: string, chiId: string): Promise<{ percorso: string; tabella: "contenuto" | "notizia" | "categoria" }> {
    const foto = await this.repository.trovaFoto(fotoId);
    if (!foto) {
      const percorso = await this.repository.trovaFotoNotizia(fotoId, chiId, new Date(oggiInItalia(new Date())));
      if (percorso) return { percorso, tabella: "notizia" };
      const diCategoria = await this.repository.trovaFotoCategoria(fotoId);
      if (!diCategoria) throw new NotFoundException("Contenuto non trovato.");
      return { percorso: diCategoria, tabella: "categoria" };
    }
    const chi = await this.repository.caricaChi(chiId, foto.bambinoId);
    if (foto.interventoId) chi.padrinoDelBambino = await this.repository.haFinanziato(chiId, foto.interventoId);
    else if (chi.finoA && foto.creatoIl >= chi.finoA) chi.padrinoDelBambino = false;
    const sua = foto.tipo === "foto" && foto.autoreId === chiId; // non le pagelle e i documenti
    if (!puoVedere(chi, { ...foto.foto, sua }, foto.consensi)) throw new NotFoundException("Contenuto non trovato.");
    return { percorso: foto.percorso, tabella: "contenuto" };
  }
}

// Senza data vale il giorno del caricamento, che mette il database.
function controllaData(data: string | undefined): void {
  const errore = data !== undefined && erroreData(data, oggiInItalia(new Date()));
  if (errore) throw new BadRequestException(errore);
}

// Dice se il consenso della famiglia copre il livello del contenuto: senza, l'immagine non si apre (FR-CON-01).
const conConsenso = <T extends { visibilita: VisibilitaFoto }>(riga: T, consensi: ConsensiFamiglia) => ({ ...riga, conConsenso: riga.visibilita === "pubblica" ? consensi.pubblicazione : consensi.padrino });

// Il limite dell'adozione chiusa vale per il padrino, non per chi gestisce le schede.
const solo = (chi: { ruoli: string[]; aggiornaSchede: boolean }) => !chi.ruoli.includes("amministratore") && !(chi.ruoli.includes("volontario") && chi.aggiornaSchede);
