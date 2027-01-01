import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { ArchivioFile } from "../../../comune/archivio/archivio-file";
import { riconosciTipoScansione } from "../../famiglie/dominio/scansione";
import { RepositoryCategorie } from "../dati/repository-categorie";
import { percorsoFoto } from "../dominio/vetrina-categoria";

const NON_TROVATA = "Categoria non trovata.";

// La foto di una categoria (FR-CAT-02): una sola, generale, non legata a una richiesta. Come quella delle notizie.
@Injectable()
export class ServizioFotoCategorie {
  constructor(
    private readonly repository: RepositoryCategorie,
    private readonly archivio: ArchivioFile,
  ) {}

  async carica(categoriaId: string, contenuto: Buffer, autoreId: string): Promise<void> {
    const tipo = riconosciTipoScansione(contenuto);
    if (!tipo || tipo.estensione === "pdf") throw new BadRequestException("La foto deve essere un JPG o un PNG.");
    const percorso = await this.archivio.salva(percorsoFoto(tipo.estensione), contenuto);
    let vecchia: string | null | undefined;
    try {
      vecchia = await this.repository.cambiaFoto(categoriaId, percorso, autoreId);
      if (vecchia === undefined) throw new NotFoundException(NON_TROVATA);
    } catch (errore) {
      await this.archivio.elimina(percorso);
      throw errore;
    }
    if (vecchia) await this.archivio.elimina(vecchia);
  }

  async togli(categoriaId: string, autoreId: string): Promise<void> {
    const vecchia = await this.repository.cambiaFoto(categoriaId, null, autoreId);
    if (vecchia === undefined) throw new NotFoundException(NON_TROVATA);
    if (vecchia) await this.archivio.elimina(vecchia);
  }
}
