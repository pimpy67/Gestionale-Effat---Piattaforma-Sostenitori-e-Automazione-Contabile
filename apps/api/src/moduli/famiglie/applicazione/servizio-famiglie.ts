import { BadRequestException, ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import { consensiEffettivi, moduloCorrente, type Scopo } from "../dominio/consensi";
import { messaggioDoppione, possibiliDoppioni } from "../dominio/doppioni";
import { percorsoArchiviato, riconosciTipoScansione, tipoDaPercorso } from "../dominio/scansione";
import { ArchivioFile } from "../../../comune/archivio/archivio-file";
import { comeModulo, DatiBambino, DatiFamiglia, DatiModulo, FamigliaConModuli, ModificheBambino, RepositoryFamiglie } from "../dati/repository-famiglie";

// Il consenso effettivo della famiglia: si calcola ogni volta dal modulo più recente, mai salvato a parte.
function consensiDi(famiglia: FamigliaConModuli) {
  return consensiEffettivi(moduloCorrente(famiglia.moduli_consenso.map(comeModulo)));
}

export interface DatiModuloCaricato extends Omit<DatiModulo, "percorsoFile"> {
  scansione: Buffer;
}

@Injectable()
export class ServizioFamiglie {
  constructor(
    private readonly repository: RepositoryFamiglie,
    private readonly archivio: ArchivioFile,
  ) {}

  async crea(dati: DatiFamiglia, autoreId: string) {
    const famiglia = await this.repository.creaFamiglia(dati, autoreId);
    return { ...famiglia, consensi: consensiDi(famiglia) };
  }

  async elenco() {
    const famiglie = await this.repository.elenco();
    return famiglie.map((f) => ({ ...f, consensi: consensiDi(f) }));
  }

  async dettaglio(id: string) {
    const famiglia = await this.repository.dettaglio(id);
    if (!famiglia) throw new NotFoundException("Famiglia non trovata.");
    return { ...famiglia, consensi: consensiDi(famiglia) };
  }

  // La scheda contiene bambini e consensi: la lettura va nel registro, dopo che la famiglia esiste.
  async scheda(id: string, autoreId: string) {
    const famiglia = await this.dettaglio(id);
    await this.repository.registraLetturaScheda(id, autoreId);
    return famiglia;
  }

  async aggiorna(id: string, dati: Partial<DatiFamiglia>, autoreId: string) {
    if (!(await this.repository.aggiornaFamiglia(id, dati, autoreId))) throw new NotFoundException("Famiglia non trovata.");
    return this.dettaglio(id);
  }

  async aggiornaBambino(id: string, dati: ModificheBambino, autoreId: string) {
    const bambino = await this.repository.aggiornaBambino(id, dati, autoreId);
    if (!bambino) throw new NotFoundException("Bambino non trovato.");
    return bambino;
  }

  // Stesso nome e stessa data di nascita: si avvisa con un 409, e decide l'amministratore (AMM-02 AC-03).
  async aggiungiBambino(famigliaId: string, dati: DatiBambino, confermaDoppione: boolean, autoreId: string) {
    await this.trovaOFallisci(famigliaId);
    if (!confermaDoppione) {
      const doppioni = possibiliDoppioni(dati.nome, await this.repository.natiIl(dati.dataNascita));
      if (doppioni.length > 0) throw new ConflictException(messaggioDoppione(doppioni));
    }
    return this.repository.aggiungiBambino(famigliaId, dati, autoreId);
  }

  // La conferma assegna il codice BAM una sola volta (FR-COD-01).
  async confermaBambino(bambinoId: string, autoreId: string) {
    const bambino = await this.repository.confermaBambino(bambinoId, autoreId);
    if (!bambino) throw new NotFoundException("Bambino non trovato.");
    return bambino;
  }

  // Il file si controlla dal contenuto, si salva nel volume e solo dopo si scrive la riga: se la riga fallisce, il file si cancella.
  async registraModulo(famigliaId: string, dati: DatiModuloCaricato, autoreId: string) {
    await this.trovaOFallisci(famigliaId);
    const tipo = riconosciTipoScansione(dati.scansione);
    if (!tipo) throw new BadRequestException("La scansione deve essere un PDF, un JPG o un PNG.");

    const percorso = await this.archivio.salva(percorsoArchiviato(tipo), dati.scansione);
    try {
      await this.repository.registraModulo(famigliaId, { ...dati, percorsoFile: percorso }, autoreId);
    } catch (errore) {
      await this.archivio.elimina(percorso);
      throw errore;
    }
    return this.dettaglio(famigliaId);
  }

  // La scansione si legge solo qui: la route è riservata all'amministratore, e ogni lettura va nel registro.
  async scansioneModulo(moduloId: string, autoreId: string) {
    const modulo = await this.repository.trovaModulo(moduloId);
    if (!modulo) throw new NotFoundException("Modulo non trovato.");
    const tipo = tipoDaPercorso(modulo.percorso_file);
    if (!tipo) throw new NotFoundException("Scansione non disponibile.");
    await this.repository.registraLetturaScansione(moduloId, autoreId);
    return { contenuto: await this.archivio.leggi(modulo.percorso_file), tipo };
  }

  async revoca(famigliaId: string, scopo: Scopo, adesso: Date, autoreId: string) {
    await this.trovaOFallisci(famigliaId);
    const revocato = await this.repository.revoca(famigliaId, scopo, adesso, autoreId);
    if (!revocato) throw new NotFoundException("Nessun modulo di consenso da revocare per questa famiglia.");
    return this.dettaglio(famigliaId);
  }

  private async trovaOFallisci(id: string) {
    const famiglia = await this.repository.dettaglio(id);
    if (!famiglia) throw new NotFoundException("Famiglia non trovata.");
    return famiglia;
  }
}
