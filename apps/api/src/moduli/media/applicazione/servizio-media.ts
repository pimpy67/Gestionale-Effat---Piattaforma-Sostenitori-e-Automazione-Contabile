import { ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { ArchivioFile } from "../../../comune/archivio/archivio-file";
import { tipoDaPercorso, TipoScansione } from "../../famiglie/dominio/scansione";
import { RepositoryMedia } from "../dati/repository-media";
import { DURATA_LINK_MS, firma, verificaFirma } from "../dominio/firma";
import { puoVedere } from "../dominio/visibilita";

export interface LinkFirmato {
  url: string;
  scadeAlle: string;
}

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
    await this.verificaVisibilita(fotoId, chiId);
    const scadenza = adesso.getTime() + DURATA_LINK_MS;
    const sigla = firma(fotoId, chiId, scadenza, this.chiave);
    await this.repository.registra(chiId, fotoId, "link richiesto");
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
    await this.repository.registra(chiId, fotoId, "file letto");
    return { contenuto, tipo };
  }

  // Chi non può vedere la foto riceve "non trovato": così non si scopre che esiste.
  private async verificaVisibilita(fotoId: string, chiId: string) {
    const foto = await this.repository.trovaFoto(fotoId);
    if (!foto) throw new NotFoundException("Contenuto non trovato.");
    const chi = await this.repository.caricaChi(chiId, foto.bambinoId);
    if (!puoVedere(chi, foto.foto, foto.consensi)) throw new NotFoundException("Contenuto non trovato.");
    return foto;
  }
}
