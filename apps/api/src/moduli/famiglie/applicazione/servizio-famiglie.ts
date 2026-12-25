import { Injectable, NotFoundException } from "@nestjs/common";
import { consensiEffettivi, moduloCorrente, type Scopo } from "../dominio/consensi";
import { comeModulo, DatiBambino, DatiFamiglia, DatiModulo, FamigliaConModuli, RepositoryFamiglie } from "../dati/repository-famiglie";

// Il consenso effettivo della famiglia: si calcola ogni volta dal modulo più recente, mai salvato a parte.
function consensiDi(famiglia: FamigliaConModuli) {
  return consensiEffettivi(moduloCorrente(famiglia.moduli_consenso.map(comeModulo)));
}

@Injectable()
export class ServizioFamiglie {
  constructor(private readonly repository: RepositoryFamiglie) {}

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

  async aggiungiBambino(famigliaId: string, dati: DatiBambino, autoreId: string) {
    await this.trovaOFallisci(famigliaId);
    return this.repository.aggiungiBambino(famigliaId, dati, autoreId);
  }

  // La conferma assegna il codice BAM una sola volta (FR-COD-01).
  async confermaBambino(bambinoId: string, autoreId: string) {
    const bambino = await this.repository.confermaBambino(bambinoId, autoreId);
    if (!bambino) throw new NotFoundException("Bambino non trovato.");
    return bambino;
  }

  async registraModulo(famigliaId: string, dati: DatiModulo, autoreId: string) {
    await this.trovaOFallisci(famigliaId);
    await this.repository.registraModulo(famigliaId, dati, autoreId);
    return this.dettaglio(famigliaId);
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
