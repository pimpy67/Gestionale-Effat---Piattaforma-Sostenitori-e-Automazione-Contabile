import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";

// Il volume dei file (PRD cap. 10 e 15): sul server è /dati/file, in sviluppo la cartella dati/file della radice.
// Nessuna route lo serve come file statico: si legge solo dal servizio, con i controlli di accesso.
const CARTELLA_PREDEFINITA = path.resolve(__dirname, "../../../../../../dati/file");

@Injectable()
export class ArchivioScansioni {
  private readonly cartella: string;

  constructor(config: ConfigService) {
    this.cartella = path.resolve(config.get<string>("CARTELLA_FILE") ?? CARTELLA_PREDEFINITA);
  }

  // Scrive il file con permessi ristretti (solo il proprietario). Restituisce il percorso relativo da salvare nel database.
  async salva(percorsoRelativo: string, contenuto: Buffer): Promise<string> {
    const completo = this.percorsoSicuro(percorsoRelativo);
    await mkdir(path.dirname(completo), { recursive: true, mode: 0o700 });
    await writeFile(completo, contenuto, { flag: "wx", mode: 0o600 });
    return percorsoRelativo;
  }

  async leggi(percorsoRelativo: string): Promise<Buffer> {
    return readFile(this.percorsoSicuro(percorsoRelativo));
  }

  // Annulla un salvataggio fallito, così non restano file senza riga nel database.
  async elimina(percorsoRelativo: string): Promise<void> {
    await rm(this.percorsoSicuro(percorsoRelativo), { force: true });
  }

  // Un percorso del database non deve mai uscire dalla cartella dei file.
  private percorsoSicuro(percorsoRelativo: string): string {
    const completo = path.resolve(this.cartella, percorsoRelativo);
    if (!completo.startsWith(this.cartella + path.sep)) {
      throw new Error("Percorso di archivio non valido.");
    }
    return completo;
  }
}
