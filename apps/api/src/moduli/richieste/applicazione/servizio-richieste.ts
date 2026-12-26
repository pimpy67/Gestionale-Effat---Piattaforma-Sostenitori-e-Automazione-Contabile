import { ConflictException, Injectable, NotFoundException, UnprocessableEntityException } from "@nestjs/common";
import { ErroreValidazione } from "../../../comune/errori/errore-validazione";
import { DatiRichiesta, RepositoryRichieste, RichiestaCompleta } from "../dati/repository-richieste";
import { erroreBambino, erroreCategoria, parole, unSoloBeneficiario, type StatoRichiesta } from "../dominio/richieste";

const SOLO_BOZZE = "Si può fare solo finché la richiesta è in bozza.";

// Le richieste di sostegno (AMM-01). Per ora solo le bozze: foto e approvazione sono i passi successivi.
@Injectable()
export class ServizioRichieste {
  constructor(private readonly repository: RepositoryRichieste) {}

  elenca(stato: StatoRichiesta | undefined, pagina: number, dimensione: number) {
    return this.repository.elenca(stato, pagina, dimensione);
  }

  async trova(id: string): Promise<RichiestaCompleta> {
    const richiesta = await this.repository.trova(id);
    if (!richiesta) throw new NotFoundException("Richiesta non trovata.");
    return richiesta;
  }

  async cercaBeneficiari(testo: string) {
    const cercate = parole(testo);
    if (cercate.length === 0) return { bambini: [], famiglie: [] };
    const [bambini, famiglie] = await Promise.all([this.repository.cercaBambini(cercate), this.repository.cercaFamiglie(cercate)]);
    return { bambini, famiglie };
  }

  async crea(dati: DatiRichiesta & { bambinoId?: string; famigliaId?: string }, autoreId: string): Promise<RichiestaCompleta> {
    if (!unSoloBeneficiario(dati)) throw new ErroreValidazione([{ campo: "beneficiario", messaggio: "Scegli un bambino oppure una famiglia." }]);
    await this.verificaCategoria(dati.categoriaId);
    if (dati.bambinoId) {
      const errore = erroreBambino(await this.repository.trovaBambino(dati.bambinoId));
      if (errore) throw new UnprocessableEntityException(errore);
    } else if (dati.famigliaId && !(await this.repository.esisteFamiglia(dati.famigliaId))) {
      throw new UnprocessableEntityException("La famiglia indicata non esiste.");
    }
    return this.repository.crea(dati, autoreId);
  }

  async aggiorna(id: string, dati: Partial<DatiRichiesta>, autoreId: string): Promise<RichiestaCompleta> {
    await this.trova(id);
    if (dati.categoriaId) await this.verificaCategoria(dati.categoriaId);
    const aggiornata = await this.repository.aggiornaBozza(id, dati, autoreId);
    if (!aggiornata) throw new ConflictException(SOLO_BOZZE);
    return aggiornata;
  }

  async elimina(id: string, autoreId: string): Promise<void> {
    const { titolo } = await this.trova(id);
    if (!(await this.repository.eliminaBozza(id, titolo, autoreId))) throw new ConflictException(SOLO_BOZZE);
  }

  private async verificaCategoria(id: string): Promise<void> {
    const errore = erroreCategoria(await this.repository.trovaCategoria(id));
    if (errore) throw new UnprocessableEntityException(errore);
  }
}
