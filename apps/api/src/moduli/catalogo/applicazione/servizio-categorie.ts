import { ConflictException, Injectable, NotFoundException, BadRequestException } from "@nestjs/common";
import { ArchivioFile } from "../../../comune/archivio/archivio-file";
import { CategoriaConVoci, DatiCategoria, eCollisione, RepositoryCategorie } from "../dati/repository-categorie";
import { costoValido, puoCancellare, TipoCategoria } from "../dominio/categorie";

export interface DatiCategoriaCompleti extends DatiCategoria {
  nome?: string;
}

const COSTO_NON_VALIDO = "Il costo di listino è maggiore di zero, oppure vuoto per un importo libero.";

type Cambiamento = { campo: string; precedente: string | null; nuovo: string | null };

// Il catalogo: categorie e checklist (PRD FR-CAT-01, FR-INT-03, FR-INT-04). Scrive l'amministratore e il volontario abilitato.
@Injectable()
export class ServizioCategorie {
  constructor(
    private readonly repository: RepositoryCategorie,
    private readonly archivio: ArchivioFile,
  ) {}

  // Le nascoste le chiede solo chi gestisce le categorie: lo controlla il controller.
  elenca(nascoste: boolean): Promise<CategoriaConVoci[]> {
    return this.repository.elenca(!nascoste);
  }

  elencaCapitoli(): Promise<{ id: string; nome: string }[]> {
    return this.repository.elencaCapitoli();
  }

  async crea(dati: { nome: string; tipo: TipoCategoria; gruppo?: string | null; costoListinoCentesimi?: number | null; capitoloId: string; inVetrina?: boolean; adozione?: boolean; frase?: string | null; inEvidenzaFinoAl?: Date | null }, autoreId: string) {
    if (!costoValido(dati.costoListinoCentesimi)) throw new BadRequestException(COSTO_NON_VALIDO);
    await this.verificaCapitolo(dati.capitoloId);
    try {
      return await this.repository.crea(dati, autoreId);
    } catch (errore) {
      if (eCollisione(errore)) throw new ConflictException("Esiste già una categoria con questo nome.");
      throw errore;
    }
  }

  async aggiorna(id: string, dati: DatiCategoriaCompleti, autoreId: string) {
    const prima = await this.trovaOFallisci(id);
    if (dati.costoListinoCentesimi !== undefined && !costoValido(dati.costoListinoCentesimi)) {
      throw new BadRequestException(COSTO_NON_VALIDO);
    }
    if (dati.capitoloId) await this.verificaCapitolo(dati.capitoloId);
    const cambiamenti = confrontaCategoria(prima, dati);
    try {
      return await this.repository.aggiorna(id, cambiamenti, dati, autoreId);
    } catch (errore) {
      if (eCollisione(errore)) throw new ConflictException("Esiste già una categoria con questo nome.");
      throw errore;
    }
  }

  // Cancellare solo se mai usata: altrimenti resta solo la possibilità di nasconderla.
  async elimina(id: string, autoreId: string): Promise<void> {
    const categoria = await this.trovaOFallisci(id);
    if (!puoCancellare(await this.repository.usi(id))) {
      throw new ConflictException("La categoria è già stata usata: si può solo nasconderla dalla vetrina.");
    }
    await this.repository.elimina(id, categoria.nome, autoreId);
    if (categoria.percorso_foto) await this.archivio.elimina(categoria.percorso_foto);
  }

  async creaVoce(categoriaId: string, dati: { nome: string; ordine?: number }, autoreId: string) {
    await this.trovaOFallisci(categoriaId);
    try {
      return await this.repository.creaVoce(categoriaId, { nome: dati.nome, ordine: dati.ordine ?? 0 }, autoreId);
    } catch (errore) {
      if (eCollisione(errore)) throw new ConflictException("Questa categoria ha già una voce con lo stesso nome.");
      throw errore;
    }
  }

  async aggiornaVoce(categoriaId: string, voceId: string, dati: { nome?: string; ordine?: number }, autoreId: string) {
    const prima = await this.repository.trovaVoce(categoriaId, voceId);
    if (!prima) throw new NotFoundException("Voce della checklist non trovata.");
    const cambiamenti: Cambiamento[] = [];
    if (dati.nome !== undefined && dati.nome !== prima.nome) cambiamenti.push({ campo: "nome", precedente: prima.nome, nuovo: dati.nome });
    if (dati.ordine !== undefined && dati.ordine !== prima.ordine) cambiamenti.push({ campo: "ordine", precedente: String(prima.ordine), nuovo: String(dati.ordine) });
    try {
      return await this.repository.aggiornaVoce(voceId, cambiamenti, dati, autoreId);
    } catch (errore) {
      if (eCollisione(errore)) throw new ConflictException("Questa categoria ha già una voce con lo stesso nome.");
      throw errore;
    }
  }

  // Gli interventi già pagati tengono la loro copia della checklist: lo storico resta leggibile (FR-CAT-01).
  async eliminaVoce(categoriaId: string, voceId: string, autoreId: string): Promise<void> {
    const voce = await this.repository.trovaVoce(categoriaId, voceId);
    if (!voce) throw new NotFoundException("Voce della checklist non trovata.");
    await this.repository.eliminaVoce(voceId, voce.nome, autoreId);
  }

  private async trovaOFallisci(id: string): Promise<CategoriaConVoci> {
    const categoria = await this.repository.trova(id);
    if (!categoria) throw new NotFoundException("Categoria non trovata.");
    return categoria;
  }

  private async verificaCapitolo(id: string): Promise<void> {
    if (!(await this.repository.trovaCapitolo(id))) throw new BadRequestException("Il capitolo indicato non esiste.");
  }
}

// Solo i campi che cambiano valore finiscono nel registro, con il valore precedente e il nuovo.
function confrontaCategoria(prima: CategoriaConVoci, dati: DatiCategoriaCompleti): Cambiamento[] {
  const cambi: Cambiamento[] = [];
  const dif = (campo: string, precedente: unknown, nuovo: unknown) => {
    if (nuovo === undefined || String(precedente ?? "") === String(nuovo ?? "")) return;
    cambi.push({ campo, precedente: precedente == null ? null : String(precedente), nuovo: nuovo == null ? null : String(nuovo) });
  };
  dif("nome", prima.nome, dati.nome);
  dif("tipo", prima.tipo, dati.tipo);
  dif("gruppo", prima.gruppo, dati.gruppo);
  dif("costo_listino_centesimi", prima.costo_listino_centesimi, dati.costoListinoCentesimi);
  dif("capitolo_id", prima.capitolo_id, dati.capitoloId);
  dif("in_vetrina", prima.in_vetrina, dati.inVetrina);
  dif("adozione", prima.adozione, dati.adozione);
  dif("frase", prima.frase, dati.frase);
  const giorno = (data: Date | null | undefined) => data && data.toISOString().slice(0, 10);
  dif("in_evidenza_fino_al", giorno(prima.in_evidenza_fino_al), giorno(dati.inEvidenzaFinoAl));
  return cambi;
}
