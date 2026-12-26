import { ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import { ErroreValidazione } from "../../../comune/errori/errore-validazione";
import type { Identita } from "../../../comune/sicurezza/identita";
import { RepositoryCarrello } from "../dati/repository-carrello";
import { erroreImporto, leggiVoce, type Voce } from "../dominio/carrello";

// Il carrello non prenota niente: chi paga per primo sostiene la richiesta (FR-SOS-02, FR-CAR-01).
@Injectable()
export class ServizioCarrello {
  constructor(private readonly repository: RepositoryCarrello) {}

  carrello(chi: Identita) {
    return this.repository.carrello(chi);
  }

  preferiti(chi: Identita) {
    return this.repository.preferiti(chi);
  }

  async metti(chi: Identita, testo: string, importoCentesimi: number | undefined): Promise<void> {
    const voce = voceValida(testo);
    if ("codice" in voce) {
      const richiesta = await this.trovaRichiesta(voce.codice);
      if (richiesta.stato === "sostenuta") throw new ConflictException("Questa richiesta è già stata sostenuta.");
      if (richiesta.stato !== "aperta") throw new ConflictException("Questa richiesta non è più disponibile.");
      return this.repository.metti(chi, { richiesta_id: richiesta.id }, richiesta.costo_centesimi);
    }
    const categoria = await this.trovaVoceFissa(voce.categoriaId);
    const errore = erroreImporto(categoria.costo_listino_centesimi, importoCentesimi);
    if (errore) throw new ErroreValidazione([{ campo: "importoCentesimi", messaggio: errore }]);
    return this.repository.metti(chi, { categoria_id: categoria.id }, importoCentesimi!);
  }

  async salva(chi: Identita, testo: string): Promise<void> {
    const voce = voceValida(testo);
    return this.repository.salva(chi, "codice" in voce ? { richiesta_id: (await this.trovaRichiesta(voce.codice)).id } : { categoria_id: (await this.trovaVoceFissa(voce.categoriaId)).id });
  }

  async togliDalCarrello(chi: Identita, testo: string): Promise<void> {
    if (!(await this.repository.togliDalCarrello(chi, voceValida(testo)))) throw new NotFoundException("Questa voce non è nel carrello.");
  }

  async togliDaiPreferiti(chi: Identita, testo: string): Promise<void> {
    if (!(await this.repository.togliDaiPreferiti(chi, voceValida(testo)))) throw new NotFoundException("Questa voce non è nei preferiti.");
  }

  private async trovaRichiesta(codice: string) {
    const richiesta = await this.repository.richiesta(codice);
    if (!richiesta) throw new NotFoundException("Richiesta non trovata.");
    return richiesta;
  }

  private async trovaVoceFissa(id: string) {
    const categoria = await this.repository.voceFissa(id);
    if (!categoria) throw new NotFoundException("Questa voce non è nella vetrina.");
    return categoria;
  }
}

function voceValida(testo: string): Voce {
  const voce = leggiVoce(testo);
  if (!voce) throw new ErroreValidazione([{ campo: "voce", messaggio: "La voce non è valida." }]);
  return voce;
}
