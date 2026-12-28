import { randomUUID } from "node:crypto";
import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { ArchivioFile } from "../../../comune/archivio/archivio-file";
import { oggiInItalia } from "../../famiglie/dominio/uscita";
import { riconosciTipoScansione, tipoDaPercorso, TipoScansione } from "../../famiglie/dominio/scansione";
import { RepositoryMedia, TipoContenuto } from "../dati/repository-media";
import { DURATA_LINK_MS, firma, verificaFirma } from "../dominio/firma";
import { livelliVisibili, puoVedere } from "../dominio/visibilita";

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
  async elencaContenuti(codice: string, chiId: string, tipo: TipoContenuto, pagina: number, dimensione: number) {
    const bambino = await this.trovaBambinoOFallisci(codice);
    const chi = await this.repository.caricaChi(chiId, bambino.id);
    const puoLeggere = chi.ruoli.includes("amministratore") || chi.padrinoDelBambino || (chi.ruoli.includes("volontario") && chi.aggiornaSchede);
    if (!puoLeggere) throw new NotFoundException("Bambino non trovato.");
    const tutti = livelliVisibili(chi, bambino.consensi);
    // Notizie e pagelle sono sempre riservate al padrino: a loro si applica solo il livello riservato, e chi le ha caricate
    // non le rilegge (FR-FOTO-01 parla solo di foto).
    const livelli = tipo === "foto" ? tutti : tutti.filter((l) => l.visibilita === "riservata" && !l.soloSue);
    if (livelli.length === 0) return { items: [], page: pagina, pageSize: dimensione, totalItems: 0 };
    const { righe, totale } = await this.repository.elencaContenuti(bambino.id, chiId, tipo, livelli, pagina, dimensione, solo(chi) ? chi.finoA : null, !solo(chi)); // il padrino non vede gli altri aiuti ricevuti (FR-VIS-01)
    return { items: righe, page: pagina, pageSize: dimensione, totalItems: totale };
  }

  // Caricamento di una foto: l'amministratore, o il volontario con il permesso di aggiornare le schede.
  // Come per le scansioni: il tipo si riconosce dal contenuto, non dal nome; qui solo JPG e PNG.
  // Foto (JPG o PNG) o pagella (PDF, JPG o PNG): stessi controlli per il tipo, il permesso e l'archivio.
  async caricaFile(codice: string, contenuto: Buffer, tipoContenuto: "foto" | "pagella", visibilita: VisibilitaFoto, autoreId: string) {
    const bambino = await this.trovaBambinoOFallisci(codice);
    const chi = await this.repository.caricaChi(autoreId, bambino.id);
    const puoCaricare = chi.ruoli.includes("amministratore") || (chi.ruoli.includes("volontario") && chi.aggiornaSchede);
    if (!puoCaricare) throw new ForbiddenException("Non hai il permesso di caricare contenuti.");
    const tipo = riconosciTipoScansione(contenuto);
    const ammessi = tipoContenuto === "foto" ? tipo?.estensione !== "pdf" : true;
    if (!tipo || !ammessi) {
      throw new BadRequestException(tipoContenuto === "foto" ? "La foto deve essere un JPG o un PNG." : "La pagella deve essere un PDF, un JPG o un PNG.");
    }
    const cartella = tipoContenuto === "foto" ? "foto" : "pagelle";
    const percorso = await this.archivio.salva(`${cartella}/${randomUUID()}.${tipo.estensione}`, contenuto);
    try {
      const riga = await this.repository.creaFile({ tipo: tipoContenuto, bambinoId: bambino.id, visibilita, percorso, autoreId });
      await this.repository.registra(autoreId, riga.id, "creazione", `${tipoContenuto} caricata`);
      return riga;
    } catch (errore) {
      await this.archivio.elimina(percorso);
      throw errore;
    }
  }

  // Una notizia della referente, scritta da chi può aggiornare le schede (VOL-02).
  async scriviNotizia(codice: string, testo: string, autoreId: string) {
    const bambino = await this.trovaBambinoOFallisci(codice);
    const chi = await this.repository.caricaChi(autoreId, bambino.id);
    const puoScrivere = chi.ruoli.includes("amministratore") || (chi.ruoli.includes("volontario") && chi.aggiornaSchede);
    if (!puoScrivere) throw new ForbiddenException("Non hai il permesso di aggiornare le schede.");
    const riga = await this.repository.creaNotizia({ bambinoId: bambino.id, testo, autoreId });
    await this.repository.registra(autoreId, riga.id, "creazione", "notizia scritta");
    return riga;
  }

  private async trovaBambinoOFallisci(codice: string) {
    const bambino = await this.repository.trovaBambino(codice);
    if (!bambino) throw new NotFoundException("Bambino non trovato.");
    return bambino;
  }

  // Chi non può vedere la foto riceve "non trovato": così non si scopre che esiste.
  private async verificaVisibilita(fotoId: string, chiId: string): Promise<{ percorso: string; tabella: "contenuto" | "notizia" }> {
    const foto = await this.repository.trovaFoto(fotoId);
    if (!foto) {
      const percorso = await this.repository.trovaFotoNotizia(fotoId, chiId, new Date(oggiInItalia(new Date())));
      if (!percorso) throw new NotFoundException("Contenuto non trovato.");
      return { percorso, tabella: "notizia" };
    }
    const chi = await this.repository.caricaChi(chiId, foto.bambinoId);
    if (foto.interventoId) chi.padrinoDelBambino = await this.repository.haFinanziato(chiId, foto.interventoId);
    else if (chi.finoA && foto.creatoIl >= chi.finoA) chi.padrinoDelBambino = false;
    const sua = foto.tipo === "foto" && foto.autoreId === chiId; // non le pagelle e i documenti
    if (!puoVedere(chi, { ...foto.foto, sua }, foto.consensi)) throw new NotFoundException("Contenuto non trovato.");
    return { percorso: foto.percorso, tabella: "contenuto" };
  }
}

// Il limite dell'adozione chiusa vale per il padrino, non per chi gestisce le schede.
const solo = (chi: { ruoli: string[]; aggiornaSchede: boolean }) => !chi.ruoli.includes("amministratore") && !(chi.ruoli.includes("volontario") && chi.aggiornaSchede);
