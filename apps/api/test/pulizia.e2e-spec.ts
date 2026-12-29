import { randomBytes, randomUUID } from "node:crypto";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import type { INestApplicationContext } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { NestFactory } from "@nestjs/core";
import { ArchivioFile } from "../src/comune/archivio/archivio-file";
import { CodaLavori } from "../src/comune/coda/coda-lavori";
import { PrismaService } from "../src/comune/database/prisma.service";
import { ANONIMO, PuliziaDati } from "../src/moduli/pulizia/pulizia-dati";
import { WorkerModule } from "../src/worker.module";

// La pulizia guarda tutto il database: il "presente" è nel 2003, così tocca solo le righe di questo test. Dati fittizi.
const ADESSO = new Date("2003-07-15T01:30:00Z");
const corsa = randomBytes(4).toString("hex");
const giorno = (testo: string) => new Date(`${testo}T00:00:00Z`);

describe("pulizia dei dati vecchi (NFR-09)", () => {
  let app: INestApplicationContext;
  let prisma: PrismaService;
  let cartella: string;
  let archivio: ArchivioFile;
  let pulizia: PuliziaDati;
  let autore: string;

  beforeAll(async () => {
    app = await NestFactory.createApplicationContext(WorkerModule, { logger: false });
    prisma = app.get(PrismaService);
    cartella = await mkdtemp(path.join(tmpdir(), "effata-pulizia-"));
    archivio = new ArchivioFile({ get: () => cartella } as unknown as ConfigService);
    pulizia = new PuliziaDati(app.get(CodaLavori), prisma, archivio, { adesso: () => ADESSO });
    autore = (await prisma.utente.create({ data: { nome: "Prova", cognome: corsa, email: `p.${corsa}@esempio.invalid`, hash_password: "x" } })).id;
  });
  afterAll(async () => {
    await app?.close();
    await rm(cartella, { recursive: true, force: true });
  });

  const ospite = (letta: string, scade: string, utente_id?: string) =>
    prisma.ospite.create({
      data: {
        email: `${randomUUID()}@esempio.invalid`, informativa_versione: "1", informativa_letta_il: giorno(letta), scade_il: giorno(scade), utente_id,
        consensi: { create: { tipo: "informativa_privacy", dato_il: giorno(letta) } },
        email_ricevute: { create: { indirizzo: "x@esempio.invalid", modello: "prova" } },
        sessioni: { create: { hash_token: randomUUID(), famiglia: randomUUID(), scade_il: giorno(scade) } },
        token_monouso: { create: { scopo: "accesso_ospite", hash_token: randomUUID(), scade_il: giorno(scade) } },
        accessi_registrati: { create: { tabella: "contenuto", record_id: randomUUID(), campo: "accesso" } },
      },
      include: { accessi_registrati: true },
    });

  it("cancella dopo 6 mesi l'ospite mai registrato, con tutto quello che lo riguarda", async () => {
    const vecchio = await ospite("2003-01-10", "2003-01-14");
    const tornato = await ospite("2003-01-20", "2003-01-27");
    const registrato = await ospite("2002-10-01", "2002-10-08", autore);
    expect((await pulizia.pulisci()).ospiti).toBe(1);
    expect(await prisma.ospite.findUnique({ where: { id: vecchio.id } })).toBeNull();
    expect(await prisma.emailInviata.count({ where: { ospite_id: vecchio.id } })).toBe(0);
    expect(await prisma.registroModifiche.findUnique({ where: { id: vecchio.accessi_registrati[0]!.id } })).toMatchObject({ ospite_id: null, campo: "accesso" });
    expect(await prisma.ospite.count({ where: { id: { in: [tornato.id, registrato.id] } } })).toBe(2);
    expect((await pulizia.pulisci()).ospiti).toBe(0);
  });

  it("cancella sessioni e link scaduti da più di 12 mesi, non quelli più recenti", async () => {
    const sessione = (scade: string) => prisma.sessione.create({ data: { utente_id: autore, hash_token: randomUUID(), famiglia: randomUUID(), scade_il: giorno(scade) } });
    const [vecchia, recente] = [await sessione("2002-07-14"), await sessione("2002-07-16")];
    expect((await pulizia.pulisci()).accessi).toBe(1);
    expect(await prisma.sessione.findMany({ where: { id: { in: [vecchia.id, recente.id] } }, select: { id: true } })).toEqual([{ id: recente.id }]);
  });

  it("dopo 10 anni il bambino uscito diventa anonimo: spariscono foto e storia, restano gli aiuti", async () => {
    const capitolo = await prisma.capitolo.upsert({ where: { nome: "Pulizia" }, create: { nome: "Pulizia" }, update: {} });
    const categoria = await prisma.categoria.create({ data: { nome: `Scuola ${corsa}`, tipo: "richiesta_personale", capitolo_id: capitolo.id } });
    const famiglia = await prisma.famiglia.create({ data: { genitore_tutore: "Prova", villaggio: "Lira", distretto: "Mukono" } });
    const bambino = async (uscito: string) => {
      const b = await prisma.bambino.create({ data: { nome: "Grace", cognome: "Prova", data_nascita: giorno("1985-05-10"), villaggio: "Lira", scuola: "Primaria", storia: "La storia", famiglia_id: famiglia.id, stato: "uscito", uscito_il: giorno(uscito), motivo_uscita: "Trasferita" } });
      const file = await archivio.salva(`bambini/${b.id}.jpg`, Buffer.from("foto"));
      const foto = await prisma.contenuto.create({ data: { bambino_id: b.id, autore_id: autore, tipo: "foto", percorso_file: file } });
      await prisma.datoSanitario.create({ data: { bambino_id: b.id, testo: "Riservato" } });
      const r = await prisma.richiesta.create({ data: { categoria_id: categoria.id, bambino_id: b.id, titolo: "La scuola di Grace", storia: "Grace studia", costo_centesimi: 18000, stato: "chiusa", foto: { create: { contenuto_id: foto.id } } } });
      await prisma.intervento.create({ data: { categoria_id: categoria.id, richiesta_id: r.id, bambino_id: b.id, costo_centesimi: 18000 } });
      await prisma.registroModifiche.create({ data: { utente_id: autore, tabella: "bambino", record_id: b.id, campo: "nome", valore_precedente: "Gracy", valore_nuovo: "Grace" } });
      return { id: b.id, file };
    };
    const [vecchio, recente] = [await bambino("1993-07-14"), await bambino("1993-07-16")];
    expect((await pulizia.pulisci()).bambini).toBe(1);

    const dopo = await prisma.bambino.findUniqueOrThrow({ where: { id: vecchio.id }, include: { contenuti: true, dati_sanitari: true, richieste: true, interventi: true } });
    expect(dopo).toMatchObject({ nome: ANONIMO, cognome: null, scuola: null, storia: null, motivo_uscita: null, contenuti: [], dati_sanitari: [], data_nascita: giorno("1985-01-01") });
    expect(dopo.richieste[0]).toMatchObject({ titolo: categoria.nome, storia: "", costo_centesimi: 18000 });
    expect(dopo.interventi).toHaveLength(1);
    expect(await prisma.registroModifiche.findFirst({ where: { record_id: vecchio.id } })).toMatchObject({ campo: "nome", valore_precedente: null, valore_nuovo: null });
    await expect(archivio.leggi(vecchio.file)).rejects.toThrow();

    expect(await prisma.bambino.findUniqueOrThrow({ where: { id: recente.id } })).toMatchObject({ nome: "Grace", storia: "La storia" });
    expect((await archivio.leggi(recente.file)).toString()).toBe("foto");
    expect((await pulizia.pulisci()).bambini).toBe(0);
  });

  it("la famiglia diventa anonima solo dopo 10 anni dall'uscita dell'ultimo figlio e dall'ultimo aiuto", async () => {
    const capitolo = await prisma.capitolo.upsert({ where: { nome: "Pulizia" }, create: { nome: "Pulizia" }, update: {} });
    const categoria = await prisma.categoria.create({ data: { nome: `Tetto ${corsa}`, tipo: "richiesta_personale", capitolo_id: capitolo.id } });
    type Aiuti = { pagato?: string; rendicontato?: string; richiesta?: "aperta" | "sostenuta" | "chiusa" };
    const famiglia = async (uscite: (string | null)[], { pagato = "1992-01-01", rendicontato = "1992-06-01", richiesta = "chiusa" }: Aiuti = {}) => {
      const f = await prisma.famiglia.create({
        data: {
          genitore_tutore: "Prova Tutore", villaggio: "Lira", distretto: "Mukono",
          bambini: { create: uscite.map((u) => ({ nome: "Joy", data_nascita: giorno("1985-05-10"), villaggio: "Lira", stato: u ? ("uscito" as const) : ("attivo" as const), uscito_il: u ? giorno(u) : null })) },
        },
      });
      const modulo = await archivio.salva(`consensi/${f.id}.pdf`, Buffer.from("modulo"));
      const foto = await archivio.salva(`famiglie/${f.id}.jpg`, Buffer.from("foto"));
      await prisma.moduloConsenso.create({ data: { famiglia_id: f.id, firmato_il: giorno("1992-01-01"), raccolto_da: "Prova", percorso_file: modulo } });
      const contenuto = await prisma.contenuto.create({ data: { famiglia_id: f.id, autore_id: autore, tipo: "foto", percorso_file: foto } });
      await prisma.richiesta.create({ data: { categoria_id: categoria.id, famiglia_id: f.id, titolo: "Il tetto di Tutore", storia: "La casa", costo_centesimi: 50000, stato: richiesta, foto: { create: { contenuto_id: contenuto.id } } } });
      await prisma.intervento.create({ data: { categoria_id: categoria.id, famiglia_id: f.id, costo_centesimi: 50000, stato: "rendicontato", creato_il: giorno(pagato), rendicontato_il: giorno(rendicontato) } });
      await prisma.registroModifiche.create({ data: { utente_id: autore, tabella: "famiglia", record_id: f.id, campo: "genitore_tutore", valore_precedente: "Prova", valore_nuovo: "Prova Tutore" } });
      return { id: f.id, modulo, foto };
    };
    const uscite = ["1990-01-01", "1993-07-14"];
    const vecchia = await famiglia(uscite, { pagato: "1993-01-01", rendicontato: "1993-07-14" });
    const daTenere = [
      await famiglia(["1990-01-01", "1993-07-16"]),
      await famiglia(["1990-01-01", null]),
      await famiglia([]),
      await famiglia(uscite, { pagato: "1993-07-16", rendicontato: "1993-08-01" }), // aiutata ancora dopo l'uscita dell'ultimo figlio
      await famiglia(uscite, { rendicontato: "1993-07-16" }),
      await famiglia(uscite, { richiesta: "aperta" }),
      await famiglia(uscite, { richiesta: "sostenuta" }),
    ];
    expect((await pulizia.pulisci()).famiglie).toBe(1);

    const dopo = await prisma.famiglia.findUniqueOrThrow({ where: { id: vecchia.id }, include: { moduli_consenso: true, contenuti: true, richieste: true, interventi: true } });
    expect(dopo).toMatchObject({ genitore_tutore: ANONIMO, villaggio: "-", distretto: "Mukono", moduli_consenso: [], contenuti: [] });
    expect(dopo.richieste[0]).toMatchObject({ titolo: categoria.nome, storia: "", costo_centesimi: 50000 });
    expect(dopo.interventi).toHaveLength(1);
    expect(await prisma.registroModifiche.findFirst({ where: { record_id: vecchia.id } })).toMatchObject({ valore_precedente: null, valore_nuovo: null });
    for (const file of [vecchia.modulo, vecchia.foto]) await expect(archivio.leggi(file)).rejects.toThrow();

    for (const f of daTenere) {
      expect(await prisma.famiglia.findUniqueOrThrow({ where: { id: f.id }, include: { moduli_consenso: true } })).toMatchObject({ genitore_tutore: "Prova Tutore", villaggio: "Lira", moduli_consenso: [{ percorso_file: f.modulo }] });
      expect((await archivio.leggi(f.modulo)).toString()).toBe("modulo");
    }
    expect((await pulizia.pulisci()).famiglie).toBe(0);
  });
});
