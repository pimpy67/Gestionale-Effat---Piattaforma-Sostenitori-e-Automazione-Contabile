import { Injectable, NotFoundException, UnprocessableEntityException } from "@nestjs/common";
import { RepositoryDatiSanitari } from "../dati/repository-dati-sanitari";
import { comeModulo } from "../dati/repository-famiglie";
import { consensiEffettivi, moduloCorrente } from "../dominio/consensi";

export interface NotaSanitaria {
  id: string;
  testo: string | null; // null se manca il consenso
  creato_il: Date;
}

// Informazioni sulla salute di un bambino (FR-RUO-02, FR-CON-01): si leggono e si scrivono solo con il
// consenso della famiglia. Dopo una revoca le note restano bloccate: si possono solo cancellare.
@Injectable()
export class ServizioDatiSanitari {
  constructor(private readonly repository: RepositoryDatiSanitari) {}

  async leggi(codice: string, autoreId: string): Promise<{ consenso: boolean; note: NotaSanitaria[] }> {
    const { id, consenso } = await this.bambino(codice);
    if (!consenso) return { consenso, note: (await this.repository.elencoSenzaTesto(id)).map((n) => ({ ...n, testo: null })) };
    await this.repository.registraLettura(id, autoreId); // prima di leggere: se il registro non va, i dati non escono (NFR-08)
    return { consenso, note: await this.repository.elenco(id) };
  }

  async aggiungi(codice: string, testo: string, autoreId: string): Promise<NotaSanitaria> {
    const { id, consenso } = await this.bambino(codice);
    if (!consenso) throw new UnprocessableEntityException("La famiglia non ha dato il consenso alle informazioni sulla salute.");
    return this.repository.aggiungi(id, testo.trim(), autoreId);
  }

  // Sempre permessa, anche senza consenso: è il modo per togliere i dati dopo una revoca.
  async elimina(codice: string, notaId: string, autoreId: string): Promise<void> {
    const { id } = await this.bambino(codice);
    if (!(await this.repository.elimina(id, notaId, autoreId))) throw new NotFoundException("Nota non trovata.");
  }

  private async bambino(codice: string) {
    const bambino = await this.repository.trovaBambino(codice);
    if (!bambino) throw new NotFoundException("Bambino non trovato.");
    return { id: bambino.id, consenso: consensiEffettivi(moduloCorrente(bambino.famiglia.moduli_consenso.map(comeModulo))).salute };
  }
}
