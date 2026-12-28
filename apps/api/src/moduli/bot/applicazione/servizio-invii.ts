import { randomUUID } from "node:crypto";
import { ConflictException, ForbiddenException, HttpException, Injectable, UnprocessableEntityException } from "@nestjs/common";
import { ArchivioFile } from "../../../comune/archivio/archivio-file";
import { riconosciTipoScansione } from "../../famiglie/dominio/scansione";
import { type EsitoInvio, type FileSalvato, type Invio, RepositoryInvii } from "../dati/repository-invii";
import { PERMESSO_PER_TIPO, type TipoInvio } from "../dominio/invii";
import type { VolontarioBot } from "./servizio-collegamenti";

const CARTELLE: Record<TipoInvio, string> = { aiuto_consegnato: "prove", aggiornamento: "foto", richiesta_aiuto: "foto" };

export function verificaPermesso(tipo: TipoInvio, volontario: VolontarioBot): void {
  if (!volontario.permessi.includes(PERMESSO_PER_TIPO[tipo])) throw new ForbiddenException("Questa azione non è abilitata per il tuo account.");
}

// La consegna del materiale dal bot al gestionale (FR-BOT-06).
@Injectable()
export class ServizioInvii {
  constructor(
    private readonly repository: RepositoryInvii,
    private readonly archivio: ArchivioFile,
  ) {}

  async ricevi(invio: Invio, file: Buffer[], volontario: VolontarioBot): Promise<EsitoInvio> {
    const prima = await this.repository.trova(invio.chiave);
    if (prima && prima.volontario_id !== volontario.id) throw new ConflictException("Questa chiave è già usata per l'invio di un'altra persona.");
    if (prima?.esito === "elaborato") return { id: prima.id, ripetuto: true, avviso: prima.motivo_rifiuto };
    const salvati: FileSalvato[] = [];
    let tenuti = false;
    try {
      verificaPermesso(invio.tipo, volontario);
      const tipi = file.map((f) => riconosciTipoScansione(f));
      if (tipi.includes(null)) throw new UnprocessableEntityException("I file devono essere foto (JPG o PNG) o PDF.");
      for (const [i, contenuto] of file.entries()) {
        const { estensione } = tipi[i]!;
        const cartella = invio.tipo === "aggiornamento" && invio.file[i]?.pagella ? "pagelle" : CARTELLE[invio.tipo];
        salvati.push({ percorso: await this.archivio.salva(`${cartella}/${randomUUID()}.${estensione}`, contenuto), pdf: estensione === "pdf" });
      }
      const esito = await this.repository.elabora(invio, salvati, volontario.id);
      tenuti = !esito.ripetuto;
      return esito;
    } catch (errore) {
      // Un rifiuto si spiega e si segnala; un guasto no: il bot riprova da solo.
      if (errore instanceof HttpException && errore.getStatus() < 500) await this.repository.rifiuta(invio, errore.message, volontario);
      throw errore;
    } finally {
      if (!tenuti) await Promise.all(salvati.map((s) => this.archivio.elimina(s.percorso)));
    }
  }
}
