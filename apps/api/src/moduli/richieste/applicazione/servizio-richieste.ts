import { ConflictException, ForbiddenException, Injectable, NotFoundException, UnprocessableEntityException } from "@nestjs/common";
import { ErroreValidazione } from "../../../comune/errori/errore-validazione";
import { DatiRichiesta, type FiltriRichieste, RepositoryRichieste, RichiestaCompleta } from "../dati/repository-richieste";
import { erroreBambino, erroreCategoria, erroreFoto, erroreModifica, mancaPerApprovare, statiModificabili, unSoloBeneficiario, type StatoRichiesta } from "../dominio/richieste";
import { calcolaPercorso } from "../dominio/percorso";
import { parole } from "../../../comune/ricerca";

const SOLO_BOZZE = "Si può fare solo finché la richiesta è in bozza.";
const CAMBIATA = "Nel frattempo la richiesta è cambiata: ricarica la pagina e riprova.";

// Chi lavora sulle richieste. Il volontario abilitato prepara solo le bozze (AMM-01 AC-01 e AC-03).
export interface Autore {
  id: string;
  amministratore: boolean;
}

// Le richieste di sostegno (AMM-01). Bozze, foto e approvazione.
@Injectable()
export class ServizioRichieste {
  constructor(private readonly repository: RepositoryRichieste) {}

  elenca(filtri: FiltriRichieste, pagina: number, dimensione: number) {
    return this.repository.elenca(filtri, pagina, dimensione);
  }

  async trova(id: string): Promise<RichiestaCompleta> {
    const richiesta = await this.repository.trova(id);
    if (!richiesta) throw new NotFoundException("Richiesta non trovata.");
    return richiesta;
  }

  async percorso(id: string) {
    const situazione = await this.repository.situazione(id);
    if (!situazione) throw new NotFoundException("Richiesta non trovata.");
    const { intervento, adozione, donazioni } = situazione;
    return {
      tappe: calcolaPercorso(situazione),
      impegni: donazioni.filter((d) => d.stato === "impegno").length,
      interventoId: intervento?.id ?? null,
      prove: intervento?.prove ?? 0,
      proveFatte: intervento?.fatte ?? 0,
      bambinoAdottato: adozione?.bambino ?? null,
    };
  }

  async cercaBeneficiari(testo: string, riservati: boolean) {
    const cercate = parole(testo);
    if (cercate.length === 0) return { bambini: [], famiglie: [] };
    const [bambini, famiglie] = await Promise.all([this.repository.cercaBambini(cercate, riservati), this.repository.cercaFamiglie(cercate, riservati)]);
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

  async aggiorna(id: string, dati: Partial<DatiRichiesta>, autore: Autore): Promise<RichiestaCompleta> {
    const { stato, costo_centesimi, categoria } = await this.trova(id);
    verificaAutore(stato, autore);
    // Rimandare lo stesso costo o la stessa categoria non è una modifica: il modulo li invia sempre.
    const categoriaCambia = dati.categoriaId !== undefined && dati.categoriaId !== categoria.id;
    const costoCambia = dati.costoCentesimi !== undefined && dati.costoCentesimi !== costo_centesimi;
    const cambi = { costoOCategoria: categoriaCambia || costoCambia, storiaVuota: dati.storia === "" };
    const errore = erroreModifica(stato, cambi);
    if (errore) throw new ConflictException(errore);
    if (categoriaCambia) await this.verificaCategoria(dati.categoriaId!);
    const aggiornata = await this.repository.aggiorna(id, dati, statiPer(autore, cambi), autore.id);
    if (!aggiornata) throw new ConflictException(CAMBIATA);
    return aggiornata;
  }

  // Quali di queste può cancellare chi le legge: solo bozze, e il volontario solo le sue.
  async cancellabili(righe: RichiestaCompleta[], autore: Autore): Promise<Set<string>> {
    const bozze = righe.filter((r) => r.stato === "bozza").map((r) => r.id);
    return new Set(autore.amministratore || bozze.length === 0 ? bozze : await this.repository.createDa(bozze, autore.id));
  }

  async elimina(id: string, autore: Autore): Promise<void> {
    const richiesta = await this.trova(id);
    verificaAutore(richiesta.stato, autore);
    if (richiesta.stato !== "bozza") throw new ConflictException(SOLO_BOZZE);
    if (!(await this.cancellabili([richiesta], autore)).has(id)) throw new ForbiddenException("Puoi cancellare solo le bozze create da te.");
    if (!(await this.repository.eliminaBozza(id, richiesta.titolo, autore.id))) throw new ConflictException(SOLO_BOZZE);
  }

  async foto(id: string) {
    return this.leggiFoto(await this.trova(id));
  }

  async scegliFoto(id: string, contenutoIds: string[], autore: Autore) {
    const richiesta = await this.trova(id);
    verificaAutore(richiesta.stato, autore);
    const erroreStato = erroreModifica(richiesta.stato);
    if (erroreStato) throw new ConflictException(erroreStato);
    const { consensoPubblicazione, foto } = await this.leggiFoto(richiesta);
    const errore = erroreFoto(contenutoIds, foto.map((f) => f.id), consensoPubblicazione);
    if (errore) throw new UnprocessableEntityException(errore);
    if (!(await this.repository.salvaFoto(id, contenutoIds, statiPer(autore), autore.id))) throw new ConflictException(CAMBIATA);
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
    if (!approvata) throw new ConflictException(CAMBIATA);
    return approvata;
  }

  // Rimando al volontario con una nota, oppure (nota null) correzione finita (AC-06).
  async segnaRimando(id: string, nota: string | null, autoreId: string): Promise<RichiestaCompleta> {
    await this.trova(id);
    const richiesta = await this.repository.segnaRimando(id, nota, autoreId);
    if (!richiesta) throw new ConflictException(SOLO_BOZZE);
    return richiesta;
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

function verificaAutore(stato: StatoRichiesta, autore: Autore): void {
  if (!autore.amministratore && stato !== "bozza") throw new ForbiddenException("La richiesta è già approvata: la può correggere solo l'amministratore.");
}

// Gli stati ammessi nella scrittura: così il volontario non tocca una bozza approvata un attimo prima.
const statiPer = (autore: Autore, cambi?: Parameters<typeof statiModificabili>[0]): StatoRichiesta[] => (autore.amministratore ? statiModificabili(cambi) : ["bozza"]);
