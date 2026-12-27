import { randomUUID } from "node:crypto";
import { BadRequestException, ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import { ArchivioFile } from "../../../comune/archivio/archivio-file";
import { riconosciTipoScansione } from "../../famiglie/dominio/scansione";
import { type Intervento, RepositoryInterventi } from "../dati/repository-interventi";

const NON_TROVATO = "Intervento non trovato.";

// Le prove che l'aiuto è arrivato (VOL-01, FR-INT-03).
@Injectable()
export class ServizioInterventi {
  constructor(
    private readonly repository: RepositoryInterventi,
    private readonly archivio: ArchivioFile,
  ) {}

  async trova(id: string): Promise<Intervento> {
    const intervento = await this.repository.trova(id);
    if (!intervento) throw new NotFoundException(NON_TROVATO);
    return intervento;
  }

  // Chi non l'ha finanziato riceve "non trovato": così non scopre che esiste (SOS-07 AC-06).
  async mio(id: string, utenteId: string): Promise<Intervento> {
    const intervento = await this.repository.mio(id, utenteId);
    if (!intervento) throw new NotFoundException(NON_TROVATO);
    return intervento;
  }

  async cambiaStato(id: string, stato: "pagato" | "in_corso" | "realizzato", autoreId: string): Promise<Intervento> {
    await this.trova(id);
    if (!(await this.repository.cambiaStato(id, stato, autoreId))) throw new ConflictException("L'intervento è già rendicontato: ha tutte le prove.");
    return this.trova(id);
  }

  async caricaProva(id: string, provaId: string, file: Buffer, autoreId: string): Promise<Intervento> {
    const intervento = await this.trova(id);
    if (!intervento.prove.some((p) => p.id === provaId)) throw new NotFoundException("Prova non trovata.");
    const tipo = riconosciTipoScansione(file);
    if (!tipo) throw new BadRequestException("La prova deve essere una foto (JPG o PNG) o un PDF.");
    const percorso = await this.archivio.salva(`prove/${randomUUID()}.${tipo.estensione}`, file);
    let salvata = false;
    try {
      salvata = await this.repository.aggiungiFile(intervento, provaId, { tipo: tipo.estensione === "pdf" ? "documento" : "foto", percorso }, autoreId);
    } finally {
      if (!salvata) await this.archivio.elimina(percorso);
    }
    if (!salvata) throw new NotFoundException(NON_TROVATO);
    return this.trova(id);
  }

  async nascondi(id: string, fileId: string, nascosto: boolean, autoreId: string): Promise<Intervento> {
    if (!(await this.repository.togliFile(id, fileId, { nascosto }, autoreId))) throw new NotFoundException("Prova non trovata.");
    return this.trova(id);
  }

  async elimina(id: string, fileId: string, autoreId: string): Promise<Intervento> {
    const percorso = await this.repository.togliFile(id, fileId, "elimina", autoreId);
    if (!percorso) throw new NotFoundException("Prova non trovata.");
    await this.archivio.elimina(percorso);
    return this.trova(id);
  }
}
