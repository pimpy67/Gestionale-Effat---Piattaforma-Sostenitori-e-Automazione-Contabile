import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { ArchivioFile } from "../../../comune/archivio/archivio-file";
import { riconosciTipoScansione } from "../../famiglie/dominio/scansione";
import { RepositoryNotizie } from "../dati/repository-notizie";
import { percorsoFoto } from "../dominio/foto-notizia";

export const NON_TROVATA = "Notizia non trovata.";

// La foto di una notizia (FR-INF-01): una sola, generale, non legata a un bambino.
@Injectable()
export class ServizioFotoNotizie {
  constructor(
    private readonly repository: RepositoryNotizie,
    private readonly archivio: ArchivioFile,
  ) {}

  async carica(notiziaId: string, contenuto: Buffer, autoreId: string): Promise<void> {
    const tipo = riconosciTipoScansione(contenuto);
    if (!tipo || tipo.estensione === "pdf") throw new BadRequestException("La foto deve essere un JPG o un PNG.");
    const percorso = await this.archivio.salva(percorsoFoto(tipo.estensione), contenuto);
    let vecchia: string | null | undefined;
    try {
      vecchia = await this.repository.cambiaFoto(notiziaId, percorso, autoreId);
      if (vecchia === undefined) throw new NotFoundException(NON_TROVATA);
    } catch (errore) {
      await this.archivio.elimina(percorso);
      throw errore;
    }
    if (vecchia) await this.archivio.elimina(vecchia);
  }

  async togli(notiziaId: string, autoreId: string): Promise<void> {
    const vecchia = await this.repository.cambiaFoto(notiziaId, null, autoreId);
    if (vecchia === undefined) throw new NotFoundException(NON_TROVATA);
    if (vecchia) await this.archivio.elimina(vecchia);
  }

  async cancellaNotizia(notiziaId: string, autoreId: string): Promise<void> {
    const notizia = await this.repository.cancella(notiziaId, autoreId);
    if (!notizia) throw new NotFoundException(NON_TROVATA);
    if (notizia.percorso_foto) await this.archivio.elimina(notizia.percorso_foto);
  }
}
