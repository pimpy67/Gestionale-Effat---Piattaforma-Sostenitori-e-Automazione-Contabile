import { ConflictException, Injectable, NotFoundException, UnprocessableEntityException } from "@nestjs/common";
import { ErroreValidazione } from "../../../comune/errori/errore-validazione";
import { DatiRichiesta, RepositoryRichieste, RichiestaCompleta } from "../dati/repository-richieste";
import { erroreBambino, erroreCategoria, erroreFoto, erroreModifica, mancaPerApprovare, parole, statiModificabili, unSoloBeneficiario, type StatoRichiesta } from "../dominio/richieste";

const SOLO_BOZZE = "Si può fare solo finché la richiesta è in bozza.";
const CAMBIATA = "Nel frattempo la richiesta è cambiata: ricarica la pagina e riprova.";

// Le richieste di sostegno (AMM-01). Bozze, foto e approvazione.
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
    const { stato, costo_centesimi, categoria } = await this.trova(id);
    // Rimandare lo stesso costo o la stessa categoria non è una modifica: il modulo li invia sempre.
    const categoriaCambia = dati.categoriaId !== undefined && dati.categoriaId !== categoria.id;
    const costoCambia = dati.costoCentesimi !== undefined && dati.costoCentesimi !== costo_centesimi;
    const cambi = { costoOCategoria: categoriaCambia || costoCambia, storiaVuota: dati.storia === "" };
    const errore = erroreModifica(stato, cambi);
    if (errore) throw new ConflictException(errore);
    if (categoriaCambia) await this.verificaCategoria(dati.categoriaId!);
    const aggiornata = await this.repository.aggiorna(id, dati, statiModificabili(cambi), autoreId);
    if (!aggiornata) throw new ConflictException(CAMBIATA);
    return aggiornata;
  }

  async elimina(id: string, autoreId: string): Promise<void> {
    const { titolo } = await this.trova(id);
    if (!(await this.repository.eliminaBozza(id, titolo, autoreId))) throw new ConflictException(SOLO_BOZZE);
  }

  async foto(id: string) {
    return this.leggiFoto(await this.trova(id));
  }

  async scegliFoto(id: string, contenutoIds: string[], autoreId: string) {
    const richiesta = await this.trova(id);
    const erroreStato = erroreModifica(richiesta.stato);
    if (erroreStato) throw new ConflictException(erroreStato);
    const { consensoPubblicazione, foto } = await this.leggiFoto(richiesta);
    const errore = erroreFoto(contenutoIds, foto.map((f) => f.id), consensoPubblicazione);
    if (errore) throw new UnprocessableEntityException(errore);
    if (!(await this.repository.salvaFoto(id, contenutoIds, statiModificabili(), autoreId))) throw new ConflictException(CAMBIATA);
    return this.leggiFoto(richiesta);
  }

  async approva(id: string, autoreId: string): Promise<RichiestaCompleta> {
    const richiesta = await this.trova(id);
    if (richiesta.stato !== "bozza") throw new ConflictException(SOLO_BOZZE);
    const manca = mancaPerApprovare({
      storia: richiesta.storia,
      moduloCaricato: await this.repository.haModulo(richiesta.bambino?.famiglia_id ?? richiesta.famiglia!.id),
      bambino: richiesta.bambino,
    });
    if (manca.length > 0) throw new UnprocessableEntityException(manca.join(" "));
    const approvata = await this.repository.approva(id, autoreId);
    if (!approvata) throw new ConflictException(SOLO_BOZZE);
    return approvata;
  }

  // Senza consenso alla pubblicazione non si propone nessuna foto, nemmeno quelle scelte prima della revoca (FR-CON-01).
  private async leggiFoto(richiesta: RichiestaCompleta) {
    const consensoPubblicazione = await this.repository.consensoPubblicazione(richiesta.bambino?.famiglia_id ?? richiesta.famiglia!.id);
    return { consensoPubblicazione, foto: consensoPubblicazione ? await this.repository.fotoPubblicabili(richiesta) : [] };
  }

  private async verificaCategoria(id: string): Promise<void> {
    const errore = erroreCategoria(await this.repository.trovaCategoria(id));
    if (errore) throw new UnprocessableEntityException(errore);
  }
}
