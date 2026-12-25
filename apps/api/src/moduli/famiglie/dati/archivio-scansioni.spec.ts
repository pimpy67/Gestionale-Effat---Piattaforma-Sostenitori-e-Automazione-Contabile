import { mkdtemp, readdir, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import type { ConfigService } from "@nestjs/config";
import { ArchivioScansioni } from "./archivio-scansioni";

describe("archivio delle scansioni (cap. 10 e 15)", () => {
  let cartella: string;
  let archivio: ArchivioScansioni;

  beforeEach(async () => {
    cartella = await mkdtemp(path.join(os.tmpdir(), "effata-scansioni-"));
    const config = { get: () => cartella } as unknown as ConfigService;
    archivio = new ArchivioScansioni(config);
  });

  afterEach(async () => {
    await rm(cartella, { recursive: true, force: true });
  });

  it("salva e rilegge il contenuto", async () => {
    const contenuto = Buffer.from("%PDF-1.4 prova");
    const percorso = await archivio.salva("moduli/prova.pdf", contenuto);
    expect(percorso).toBe("moduli/prova.pdf");
    expect((await archivio.leggi(percorso)).equals(contenuto)).toBe(true);
  });

  it("non sovrascrive un file già presente", async () => {
    await archivio.salva("moduli/doppio.pdf", Buffer.from("%PDF-1"));
    await expect(archivio.salva("moduli/doppio.pdf", Buffer.from("%PDF-2"))).rejects.toThrow();
  });

  it("rifiuta i percorsi che escono dalla cartella dei file", async () => {
    await expect(archivio.salva("../fuori.pdf", Buffer.from("x"))).rejects.toThrow("Percorso di archivio non valido.");
    await expect(archivio.leggi("../../etc/passwd")).rejects.toThrow("Percorso di archivio non valido.");
    await expect(archivio.elimina("/tmp/altro")).rejects.toThrow("Percorso di archivio non valido.");
  });

  it("elimina un salvataggio annullato", async () => {
    await archivio.salva("moduli/annullato.png", Buffer.from("x"));
    await archivio.elimina("moduli/annullato.png");
    expect(await readdir(path.join(cartella, "moduli"))).toEqual([]);
  });
});
