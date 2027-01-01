import { randomBytes } from "node:crypto";
import type { Server } from "node:http";
import { access, mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { AppModule } from "../src/app.module";
import { configuraApp } from "../src/comune/configura-app";
import { PrismaService } from "../src/comune/database/prisma.service";
import { ElencoPasswordViolate } from "../src/moduli/accessi/applicazione/porte";
import { codiceTotp } from "../src/moduli/accessi/applicazione/totp";
import { CifraturaArgon2 } from "../src/moduli/accessi/infrastruttura/cifratura-argon2";
import { EmailDaInviare, InvioEmail } from "../src/moduli/notifiche/applicazione/invio-email";

// Richiede un PostgreSQL raggiungibile con DATABASE_URL e le migrazioni applicate. Dati fittizi, file in una cartella temporanea.

class PostinoFinto extends InvioEmail {
  async invia(_email: EmailDaInviare): Promise<void> {}
}

const PASSWORD = "una-frase-lunga-e-sicura";
const corsa = randomBytes(4).toString("hex");
const indirizzo = (nome: string) => `${nome}.${corsa}@esempio.invalid`;
const JPG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0x10, 0x4a, 0x46, 0x49, 0x46, 0, 1, 1, 0, 0, 1, 0, 1, 0, 0, 0xff, 0xd9]);
const PDF = Buffer.from("%PDF-1.4\n% non una foto\n%%EOF\n");
const PAGINE_DA_SCANSIONE = 1;

type Ruolo = "amministratore" | "volontario" | "sostenitore" | "ospite";

describe("contenuti: foto di un bambino, caricamento ed elenco (FR-FOTO-01)", () => {
  let app: INestApplication;
  let http: Server;
  let prisma: PrismaService;
  let cartellaFile: string;
  const segreti = new Map<string, string>();
  const emails = new Map<string, string>();
  const bearers = new Map<string, string>();
  const id: Record<string, string> = {};
  let codice = "";

  beforeAll(async () => {
    cartellaFile = await mkdtemp(path.join(os.tmpdir(), "effata-e2e-contenuti-"));
    process.env.CARTELLA_FILE = cartellaFile;
    process.env.LIMITE_TENTATIVI_IP = "1000";
    process.env.LIMITE_TENTATIVI_EMAIL = "1000";
    const modulo = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(InvioEmail)
      .useValue(new PostinoFinto())
      .overrideProvider(ElencoPasswordViolate)
      .useValue({ contiene: async () => false })
      .compile();
    app = modulo.createNestApplication();
    configuraApp(app);
    await app.init();
    http = app.getHttpServer();
    prisma = app.get(PrismaService);
    await creaDati();
  });

  afterAll(async () => {
    await app.close();
    await rm(cartellaFile, { recursive: true, force: true });
  });

  async function creaUtente(nome: string, ruoli: Ruolo[]): Promise<void> {
    const email = indirizzo(nome);
    const utente = await prisma.utente.create({
      data: {
        nome: "Anna",
        cognome: nome,
        email,
        email_confermata_il: new Date(),
        hash_password: await new CifraturaArgon2().calcola(PASSWORD),
        ruoli: { create: ruoli.map((ruolo) => ({ ruolo })) },
      },
    });
    id[nome] = utente.id;
    emails.set(nome, email);
  }

  // Accesso: la verifica in due passaggi vale solo per amministratore e volontario.
  async function accedi(email: string): Promise<string> {
    const primo = await request(http).post("/api/v1/auth/accesso").send({ email, password: PASSWORD }).expect(200);
    if (primo.body.tokenAccesso) return `Bearer ${primo.body.tokenAccesso}`;
    if (primo.body.passaggio === "attivazione") {
      const { body } = await request(http).post("/api/v1/auth/due-passaggi/attivazione").send({ tokenVerifica: primo.body.tokenVerifica }).expect(200);
      const fine = await request(http)
        .post("/api/v1/auth/due-passaggi/conferma")
        .send({ tokenVerifica: primo.body.tokenVerifica, codice: codiceTotp(body.segreto, new Date()) })
        .expect(200);
      segreti.set(email, body.segreto);
      return `Bearer ${fine.body.tokenAccesso}`;
    }
    const fine = await request(http)
      .post("/api/v1/auth/due-passaggi/verifica")
      .send({ tokenVerifica: primo.body.tokenVerifica, codice: codiceTotp(segreti.get(email)!, new Date()) })
      .expect(200);
    return `Bearer ${fine.body.tokenAccesso}`;
  }

  // Una famiglia con un bambino (codice BAM), un modulo con padrino e pubblicazione, un padrino con adozione attiva.
  async function creaDati() {
    await creaUtente("admin", ["amministratore"]);
    await creaUtente("volontario", ["volontario"]);
    await creaUtente("volontario-abilitato", ["volontario"]);
    await creaUtente("padrino", ["sostenitore"]);
    await creaUtente("altro-sostenitore", ["sostenitore"]);
    await creaUtente("ospite", ["ospite"]);
    await prisma.permessoVolontario.create({ data: { utente_id: id["volontario-abilitato"], azione: "aggiorna_schede" } });
    for (const nome of ["admin", "volontario", "volontario-abilitato", "padrino", "altro-sostenitore", "ospite"]) {
      bearers.set(nome, await accedi(emails.get(nome)!));
    }
    const adminBearer = bearers.get("admin")!;
    const { body: famiglia } = await request(http)
      .post("/api/v1/famiglie")
      .set("Authorization", adminBearer)
      .send({ genitoreTutore: "Mariam Akello", villaggio: "Lira", distretto: "Lira" })
      .expect(201);
    // Il codice BAM- viene dalla sequenza del database, come alla conferma della scheda (FR-COD-01).
    const [{ n }] = await prisma.$queryRaw<{ n: bigint }[]>`SELECT nextval('seq_codice_bambino') AS n`;
    codice = `BAM-${String(n).padStart(4, "0")}`;
    const bambino = await prisma.bambino.create({
      data: { famiglia_id: famiglia.id, nome: "Grace", data_nascita: new Date("2016-03-14"), villaggio: "Lira", codice },
    });
    id.bambino = bambino.id;
    id.famiglia = famiglia.id;
    id.codiceFamiglia = famiglia.codice;
    await request(http)
      .post(`/api/v1/famiglie/${famiglia.id}/moduli-consenso`)
      .set("Authorization", adminBearer)
      .field("firmatoIl", "2026-12-20")
      .field("raccoltoDa", "Silvia")
      .field("padrino", "true")
      .field("pubblicazione", "true")
      .field("compleanno", "false")
      .field("salute", "false")
      .attach("scansione", PDF, { filename: "modulo.pdf", contentType: "application/pdf" })
      .expect(201);
    const sostenitore = await prisma.sostenitore.create({
      data: { utente_id: id.padrino, email: indirizzo("padrino-sostenitore"), nome: "Paolo" },
    });
    await prisma.adozione.create({
      data: { sostenitore_id: sostenitore.id, bambino_id: bambino.id, importo_annuale_centesimi: 5000, inizio: new Date() },
    });
  }

  it("un JPG caricato dall'amministratore torna con il suo id e finisce nel registro", async () => {
    const { body } = await request(http)
      .post(`/api/v1/bambini/${codice}/contenuti`)
      .set("Authorization", bearers.get("admin")!)
      .field("visibilita", "pubblica")
      .attach("file", JPG, { filename: "foto.jpg", contentType: "image/jpeg" })
      .expect(201);
    expect(body.tipo).toBe("foto");
    expect(body.visibilita).toBe("pubblica");
    id.pubblica = body.id;
    const righe = await prisma.registroModifiche.findMany({ where: { tabella: "contenuto", record_id: body.id, campo: "creazione" } });
    expect(righe.map((r) => r.valore_nuovo)).toEqual(["foto caricata"]);
  });

  it("una foto riservata la carica l'amministratore", async () => {
    const { body } = await request(http)
      .post(`/api/v1/bambini/${codice}/contenuti`)
      .set("Authorization", bearers.get("admin")!)
      .field("visibilita", "riservata")
      .attach("file", JPG, { filename: "foto.jpg", contentType: "image/jpeg" })
      .expect(201);
    id.riservata = body.id;
  });

  it("un PDF non è una foto", async () => {
    await request(http)
      .post(`/api/v1/bambini/${codice}/contenuti`)
      .set("Authorization", bearers.get("admin")!)
      .field("visibilita", "pubblica")
      .attach("file", PDF, { filename: "falso.pdf", contentType: "application/pdf" })
      .expect(400);
  });

  it("una visibilità non prevista è rifiutata", async () => {
    await request(http)
      .post(`/api/v1/bambini/${codice}/contenuti`)
      .set("Authorization", bearers.get("admin")!)
      .field("visibilita", "segreta")
      .attach("file", JPG, { filename: "foto.jpg", contentType: "image/jpeg" })
      .expect(400);
  });

  it("il volontario senza permesso non carica foto, quello abilitato sì", async () => {
    await request(http)
      .post(`/api/v1/bambini/${codice}/contenuti`)
      .set("Authorization", bearers.get("volontario")!)
      .field("visibilita", "pubblica")
      .attach("file", JPG, { filename: "foto.jpg", contentType: "image/jpeg" })
      .expect(403);
    await request(http)
      .post(`/api/v1/bambini/${codice}/contenuti`)
      .set("Authorization", bearers.get("volontario-abilitato")!)
      .field("visibilita", "pubblica")
      .attach("file", JPG, { filename: "foto.jpg", contentType: "image/jpeg" })
      .expect(201);
  });

  it("l'ospite non carica e non elenca", async () => {
    await request(http)
      .post(`/api/v1/bambini/${codice}/contenuti`)
      .set("Authorization", bearers.get("ospite")!)
      .field("visibilita", "pubblica")
      .attach("file", JPG, { filename: "foto.jpg", contentType: "image/jpeg" })
      .expect(403);
    await request(http).get(`/api/v1/bambini/${codice}/contenuti`).set("Authorization", bearers.get("ospite")!).expect(403);
  });

  it("l'amministratore vede tutte le foto, paginate e con il totale", async () => {
    const { body } = await request(http)
      .get(`/api/v1/bambini/${codice}/contenuti?page=1&pageSize=${PAGINE_DA_SCANSIONE}`)
      .set("Authorization", bearers.get("admin")!)
      .expect(200);
    expect(body.items).toHaveLength(1);
    expect(body.totalItems).toBe(3);
    expect(body.page).toBe(1);
    expect(body.pageSize).toBe(1);
  });

  it("il padrino vede le foto pubbliche e le riservate; il sostenitore non abbinato non vede il bambino", async () => {
    const padrino = await request(http).get(`/api/v1/bambini/${codice}/contenuti`).set("Authorization", bearers.get("padrino")!).expect(200);
    expect(padrino.body.totalItems).toBe(3);
    expect(padrino.body.items.map((i: { visibilita: string }) => i.visibilita)).toContain("riservata");
    await request(http).get(`/api/v1/bambini/${codice}/contenuti`).set("Authorization", bearers.get("altro-sostenitore")!).expect(404);
  });

  it("un codice inesistente non trova nulla", async () => {
    await request(http).get("/api/v1/bambini/BAM-NON-ESISTE/contenuti").set("Authorization", bearers.get("admin")!).expect(404);
  });

  it("la notizia la scrive chi può aggiornare le schede, è riservata e il testo torna nella risposta", async () => {
    const { body } = await request(http)
      .post(`/api/v1/bambini/${codice}/notizie`)
      .set("Authorization", bearers.get("volontario-abilitato")!)
      .send({ testo: "Grace ha imparato a leggere." })
      .expect(201);
    expect(body.tipo).toBe("notizia");
    expect(body.visibilita).toBe("riservata");
    expect(body.testo).toBe("Grace ha imparato a leggere.");
    id.notizia = body.id;
  });

  it("la notizia senza testo o troppo lunga è rifiutata, e il volontario senza permesso non la scrive", async () => {
    await request(http).post(`/api/v1/bambini/${codice}/notizie`).set("Authorization", bearers.get("admin")!).send({ testo: "" }).expect(400);
    await request(http).post(`/api/v1/bambini/${codice}/notizie`).set("Authorization", bearers.get("admin")!).send({ testo: "x".repeat(2001) }).expect(400);
    await request(http).post(`/api/v1/bambini/${codice}/notizie`).set("Authorization", bearers.get("volontario")!).send({ testo: "Ciao" }).expect(403);
  });

  it("l'elenco delle notizie è separato da quello delle foto, e lo vede il padrino", async () => {
    const notizie = await request(http).get(`/api/v1/bambini/${codice}/contenuti?tipo=notizia`).set("Authorization", bearers.get("padrino")!).expect(200);
    expect(notizie.body.totalItems).toBe(1);
    expect(notizie.body.items[0].testo).toBe("Grace ha imparato a leggere.");
    const foto = await request(http).get(`/api/v1/bambini/${codice}/contenuti`).set("Authorization", bearers.get("padrino")!).expect(200);
    expect(foto.body.totalItems).toBe(3);
    expect(foto.body.items.every((i: { tipo: string }) => i.tipo === "foto")).toBe(true);
  });

  it("l'altro sostenitore non vede le notizie del bambino, né l'ospite", async () => {
    await request(http).get(`/api/v1/bambini/${codice}/contenuti?tipo=notizia`).set("Authorization", bearers.get("altro-sostenitore")!).expect(404);
    await request(http).get(`/api/v1/bambini/${codice}/contenuti?tipo=notizia`).set("Authorization", bearers.get("ospite")!).expect(403);
  });

  it("un tipo di contenuto non previsto è rifiutato", async () => {
    await request(http).get(`/api/v1/bambini/${codice}/contenuti?tipo=video`).set("Authorization", bearers.get("admin")!).expect(400);
  });

  it("la pagella, anche in PDF, la carica chi può aggiornare le schede ed è sempre riservata", async () => {
    const { body } = await request(http)
      .post(`/api/v1/bambini/${codice}/pagelle`)
      .set("Authorization", bearers.get("volontario-abilitato")!)
      .attach("file", PDF, { filename: "pagella.pdf", contentType: "application/pdf" })
      .expect(201);
    expect(body.tipo).toBe("pagella");
    expect(body.visibilita).toBe("riservata");
    id.pagella = body.id;
  });

  it("il volontario senza permesso non carica pagelle, e senza file si ha un errore chiaro", async () => {
    await request(http)
      .post(`/api/v1/bambini/${codice}/pagelle`)
      .set("Authorization", bearers.get("volontario")!)
      .attach("file", PDF, { filename: "pagella.pdf", contentType: "application/pdf" })
      .expect(403);
    await request(http).post(`/api/v1/bambini/${codice}/pagelle`).set("Authorization", bearers.get("admin")!).expect(400);
  });

  it("la pagella si elenca a parte e la vede il padrino, non l'altro sostenitore", async () => {
    const padrino = await request(http).get(`/api/v1/bambini/${codice}/contenuti?tipo=pagella`).set("Authorization", bearers.get("padrino")!).expect(200);
    expect(padrino.body.totalItems).toBe(1);
    expect(padrino.body.items[0].tipo).toBe("pagella");
    await request(http).get(`/api/v1/bambini/${codice}/contenuti?tipo=pagella`).set("Authorization", bearers.get("altro-sostenitore")!).expect(404);
    const foto = await request(http).get(`/api/v1/bambini/${codice}/contenuti`).set("Authorization", bearers.get("admin")!).expect(200);
    expect(foto.body.totalItems).toBe(3);
  });

  it("il padrino ottiene il link firmato alla pagella, che è un PDF", async () => {
    const { body } = await request(http).get(`/api/v1/media/${id.pagella}`).set("Authorization", bearers.get("padrino")!).expect(200);
    const file = await request(http).get(body.url).expect(200);
    expect(file.headers["content-type"]).toContain("application/pdf");
  });

  describe("foto di una famiglia, nascondere ed eliminare (FR-FOTO-01)", () => {
    const chiama = (metodo: "get" | "post" | "patch" | "delete", rotta: string, chi = "admin") => request(http)[metodo](`/api/v1${rotta}`).set("Authorization", bearers.get(chi)!);
    const carica = async (rotta: string, visibilita: string) =>
      (await chiama("post", rotta).field("visibilita", visibilita).attach("file", JPG, { filename: "foto.jpg", contentType: "image/jpeg" }).expect(201)).body as { id: string; conConsenso: boolean; prova: boolean };
    const deiFile = async (idFoto: string) => (await prisma.contenuto.findUnique({ where: { id: idFoto } }))?.percorso_file ?? null;

    it("l'amministratore carica la foto di una famiglia, che si può scegliere per la vetrina della sua richiesta", async () => {
      const casa = await carica(`/famiglie/${id.famiglia}/contenuti`, "pubblica");
      expect(casa).toMatchObject({ conConsenso: true, prova: false });
      const elenco = await chiama("get", `/famiglie/${id.famiglia}/contenuti`).expect(200);
      expect(elenco.body.items.map((c: { id: string }) => c.id)).toEqual([casa.id]); // non quelle dei bambini
      const capitolo = await prisma.capitolo.create({ data: { nome: `Case ${corsa}` } });
      const categoria = await prisma.categoria.create({ data: { nome: `Casa ${corsa}`, tipo: "richiesta_personale", capitolo_id: capitolo.id } });
      const richiesta = await prisma.richiesta.create({ data: { categoria_id: categoria.id, famiglia_id: id.famiglia!, titolo: "Una casa", storia: "", costo_centesimi: 150000 } });
      const foto = await chiama("patch", `/richieste/${richiesta.id}/foto`).send({ contenutoIds: [casa.id] }).expect(200);
      expect(foto.body.foto).toEqual([{ id: casa.id, posizione: 1 }]);
      id.casa = casa.id;
      id.richiesta = richiesta.id;
    });

    it("le richieste si filtrano per il codice del bambino o della famiglia", async () => {
      const dellaFamiglia = await chiama("get", `/richieste?beneficiario=${id.codiceFamiglia}`).expect(200);
      expect(dellaFamiglia.body.items.map((r: { id: string }) => r.id)).toEqual([id.richiesta]);
      expect((await chiama("get", `/richieste?beneficiario=${codice}`).expect(200)).body.totalItems).toBe(0);
      await chiama("get", "/richieste?beneficiario=Grace").expect(400);
    });

    it("solo l'amministratore gestisce le foto: gli altri non elencano, non nascondono e non eliminano", async () => {
      for (const chi of ["volontario-abilitato", "padrino", "ospite"]) {
        await chiama("get", `/famiglie/${id.famiglia}/contenuti`, chi).expect(403);
        await chiama("patch", `/media/${id.casa}`, chi).send({ nascosto: true }).expect(403);
        await chiama("delete", `/media/${id.casa}`, chi).expect(403);
      }
      await request(http).delete(`/api/v1/media/${id.casa}`).expect(401);
      await chiama("get", "/famiglie/non-un-id/contenuti").expect(404);
      await chiama("post", "/famiglie/00000000-0000-7000-8000-000000000000/contenuti").field("visibilita", "pubblica").attach("file", JPG, { filename: "f.jpg", contentType: "image/jpeg" }).expect(404);
      await chiama("post", `/famiglie/${id.famiglia}/contenuti`).field("visibilita", "pubblica").attach("file", PDF, { filename: "f.pdf", contentType: "application/pdf" }).expect(400);
    });

    it("una foto nascosta sparisce per tutti tranne che per l'amministratore, e si può mostrare di nuovo", async () => {
      const link = await chiama("get", `/media/${id.pubblica}`, "ospite").expect(200);
      await chiama("patch", `/media/${id.pubblica}`).send({ nascosto: true }).expect(204);
      await chiama("get", `/media/${id.pubblica}`, "ospite").expect(404);
      await request(http).get(link.body.url).expect(404); // anche il link già dato
      await chiama("get", `/media/${id.pubblica}`).expect(200);
      await chiama("patch", `/media/${id.pubblica}`).send({ nascosto: "forse" }).expect(400);
      await chiama("patch", `/media/${id.pubblica}`).send({ nascosto: false }).expect(204);
      await chiama("get", `/media/${id.pubblica}`, "ospite").expect(200);
      expect(await prisma.registroModifiche.count({ where: { record_id: id.pubblica!, campo: "nascosto", utente_id: id.admin! } })).toBe(2);
    });

    it("una foto eliminata sparisce dalla vetrina, dal disco e dall'elenco; nel registro resta chi è stato", async () => {
      const percorso = path.join(cartellaFile, (await deiFile(id.casa!))!);
      await access(percorso);
      await chiama("delete", `/media/${id.casa}`).expect(204);
      await expect(access(percorso)).rejects.toThrow();
      expect((await chiama("get", `/richieste/${id.richiesta}/foto`).expect(200)).body.foto).toEqual([]);
      expect((await chiama("get", `/famiglie/${id.famiglia}/contenuti`).expect(200)).body.totalItems).toBe(0);
      expect(await prisma.registroModifiche.count({ where: { record_id: id.casa!, campo: "eliminazione", utente_id: id.admin! } })).toBe(1);
      await chiama("delete", `/media/${id.casa}`).expect(404);
    });

    it("eliminata la foto che è la prova di un aiuto, l'aiuto torna da rendicontare", async () => {
      const { categoria_id } = await prisma.richiesta.findUniqueOrThrow({ where: { id: id.richiesta! } });
      const intervento = await prisma.intervento.create({ data: { categoria_id, famiglia_id: id.famiglia!, costo_centesimi: 150000, stato: "in_corso", prove: { create: { nome: "Foto della casa finita" } } }, include: { prove: true } });
      const prova = await chiama("post", `/interventi/${intervento.id}/prove/${intervento.prove[0]!.id}/file`).attach("file", JPG, { filename: "casa.jpg", contentType: "image/jpeg" }).expect(201);
      expect(prova.body.stato).toBe("rendicontato");
      const { body } = await chiama("get", `/famiglie/${id.famiglia}/contenuti`).expect(200);
      expect(body.items).toEqual([expect.objectContaining({ prova: true })]);
      await chiama("delete", `/media/${body.items[0].id}`).expect(204);
      expect((await prisma.intervento.findUniqueOrThrow({ where: { id: intervento.id } })).stato).not.toBe("rendicontato");
    });

    it("senza consenso l'amministratore non vede l'immagine, ma trova la foto e la può eliminare (FR-CON-01)", async () => {
      const foto = await carica(`/bambini/${codice}/contenuti`, "pubblica");
      const casa = await carica(`/famiglie/${id.famiglia}/contenuti`, "pubblica");
      const moduli = await prisma.moduloConsenso.findMany({ where: { famiglia_id: id.famiglia! } });
      await chiama("post", `/famiglie/${id.famiglia}/revoche`).send({ scopo: "pubblicazione" }).expect(201);
      await chiama("get", `/media/${foto.id}`).expect(404);
      const trova = async (rotta: string, chi = "admin") => (await chiama("get", rotta, chi).expect(200)).body.items as { id: string; conConsenso: boolean }[];
      const elenco = `/bambini/${codice}/contenuti`;
      expect((await trova(elenco)).map((c) => c.id)).not.toContain(foto.id);
      expect((await trova(`${elenco}?gestione=true`)).find((c) => c.id === foto.id)?.conConsenso).toBe(false);
      expect((await trova(`${elenco}?gestione=true`, "padrino")).map((c) => c.id)).not.toContain(foto.id); // vale solo per l'amministratore
      expect((await trova(`/famiglie/${id.famiglia}/contenuti`)).find((c) => c.id === casa.id)?.conConsenso).toBe(false);
      await chiama("delete", `/media/${foto.id}`).expect(204);
      await chiama("delete", `/media/${casa.id}`).expect(204);
      for (const { id: modulo, ...prima } of moduli) await prisma.moduloConsenso.update({ where: { id: modulo }, data: prima }); // i test dopo ripartono dal consenso
    });
  });

  describe("data vera dei contenuti e dati della pagella (FR-FOTO-02)", () => {
    const chiama = (metodo: "get" | "post" | "patch" | "delete", rotta: string, chi = "admin") => request(http)[metodo](`/api/v1${rotta}`).set("Authorization", bearers.get(chi)!);
    const elenco = async (tipo: string, chi = "admin") => (await chiama("get", `/bambini/${codice}/contenuti?tipo=${tipo}&pageSize=100`, chi).expect(200)).body.items as { id: string; data: string; creatoIl: string; pagella: unknown }[];
    const caricaPagella = async (data?: string) => {
      const invio = chiama("post", `/bambini/${codice}/pagelle`, "volontario-abilitato");
      if (data) void invio.field("data", data);
      return (await invio.attach("file", PDF, { filename: "pagella.pdf", contentType: "application/pdf" }).expect(201)).body as { id: string; data: string; pagella: unknown };
    };
    const DATI = {
      anno: 2025,
      trimestre: 1,
      classe: " Middle ",
      posizione: 4,
      alunni: 37,
      commento: "Good start",
      voti: [
        { materia: "Matematica", voto: 65, massimo: 100 },
        { materia: "Lettura", voto: 40, massimo: 50 },
      ],
    };

    it("senza data vale il giorno del caricamento; con la data l'elenco va dal più vecchio al più recente", async () => {
      const oggi = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Rome" }).format(new Date());
      expect((await elenco("pagella")).map((c) => c.data)).toEqual([oggi]);
      const recente = await caricaPagella("2025-08-15");
      const vecchia = await caricaPagella("2025-04-25");
      expect(vecchia).toMatchObject({ data: "2025-04-25", pagella: null });
      expect((await elenco("pagella", "padrino")).map((c) => c.id)).toEqual([vecchia.id, recente.id, id.pagella]);
      id.vecchia = vecchia.id;
      const notizia = await chiama("post", `/bambini/${codice}/notizie`).send({ testo: "Una notizia di prima.", data: "2024-12-25" }).expect(201);
      expect((await elenco("notizia", "padrino"))[0]!.id).toBe(notizia.body.id);
      const foto = await chiama("post", `/bambini/${codice}/contenuti`).field("visibilita", "riservata").field("data", "2024-12-25").attach("file", JPG, { filename: "f.jpg", contentType: "image/jpeg" }).expect(201);
      expect((await elenco("foto", "padrino"))[0]!.id).toBe(foto.body.id);
      await chiama("delete", `/media/${foto.body.id}`).expect(204);
    });

    it("una data futura, che non esiste o scritta male è rifiutata, anche al caricamento", async () => {
      for (const data of ["2999-01-01", "2025-02-30", "25/04/2025", "", null]) {
        await chiama("patch", `/media/${id.vecchia}`).send({ data }).expect(400);
        if (data !== null) await chiama("post", `/bambini/${codice}/notizie`).send({ testo: "Ciao", data }).expect(400);
      }
      await chiama("post", `/bambini/${codice}/pagelle`).field("data", "2999-01-01").attach("file", PDF, { filename: "p.pdf", contentType: "application/pdf" }).expect(400);
      await chiama("patch", `/media/${id.vecchia}`).send({}).expect(400);
    });

    it("l'amministratore corregge la data: l'ordine cambia e resta nel registro", async () => {
      await chiama("patch", `/media/${id.pagella}`).send({ data: "2025-01-10" }).expect(204);
      expect((await elenco("pagella"))[0]!.id).toBe(id.pagella);
      const righe = await prisma.registroModifiche.findMany({ where: { record_id: id.pagella!, campo: "data" } });
      expect(righe).toEqual([expect.objectContaining({ valore_nuovo: "2025-01-10", utente_id: id.admin })]);
      await chiama("patch", "/media/00000000-0000-7000-8000-000000000000").send({ data: "2025-01-10" }).expect(404);
    });

    it("i dati della pagella li scrive l'amministratore e li vede il padrino, con il totale calcolato", async () => {
      await chiama("patch", `/media/${id.vecchia}`).send({ pagella: DATI }).expect(204);
      const mia = (await elenco("pagella", "padrino")).find((c) => c.id === id.vecchia)!;
      expect(mia.pagella).toEqual({ ...DATI, classe: "Middle", totale: { punti: 105, massimo: 150 } });
      await chiama("patch", `/media/${id.vecchia}`).send({ pagella: { anno: 2025, trimestre: 2, voti: [] } }).expect(204); // riscrive tutto
      expect((await elenco("pagella")).find((c) => c.id === id.vecchia)!.pagella).toEqual({ anno: 2025, trimestre: 2, classe: null, posizione: null, alunni: null, commento: null, voti: [], totale: null });
      const registro = await prisma.registroModifiche.findMany({ where: { record_id: id.vecchia!, campo: "pagella" }, orderBy: { creato_il: "asc" } });
      expect(registro.map((r) => r.valore_nuovo)).toEqual(["2025, trimestre 1", "2025, trimestre 2"]); // mai i voti
    });

    it("dati sbagliati, contenuti che non sono pagelle e ruoli diversi sono rifiutati", async () => {
      const voto = (v: object) => ({ ...DATI, voti: [v] });
      for (const pagella of [
        { ...DATI, trimestre: 4 },
        { ...DATI, anno: 2099 },
        { ...DATI, posizione: 38 },
        { ...DATI, voti: undefined },
        voto({ materia: "Lettura", voto: 51, massimo: 50 }),
        voto({ materia: " ", voto: 5, massimo: 50 }),
        voto({ materia: "Lettura", voto: 5.5, massimo: 50 }),
      ])
        await chiama("patch", `/media/${id.vecchia}`).send({ pagella }).expect(400);
      await chiama("patch", `/media/${id.notizia}`).send({ pagella: DATI }).expect(400);
      for (const chi of ["volontario-abilitato", "padrino", "ospite"]) {
        await chiama("patch", `/media/${id.vecchia}`, chi).send({ data: "2025-01-10" }).expect(403);
        await chiama("patch", `/media/${id.vecchia}`, chi).send({ pagella: DATI }).expect(403);
      }
    });

    it("una data vecchia non mostra all'ex padrino ciò che è arrivato dopo la chiusura (FR-ADO-03)", async () => {
      const adozione = await prisma.adozione.findFirstOrThrow({ where: { bambino_id: id.bambino! } });
      await prisma.adozione.update({ where: { id: adozione.id }, data: { stato: "chiusa", motivo_chiusura: "Prova", inizio: new Date("2025-01-01"), fine: new Date("2025-12-31") } });
      expect(await elenco("pagella", "padrino")).toEqual([]);
      await prisma.adozione.update({ where: { id: adozione.id }, data: { stato: "attiva", motivo_chiusura: null, inizio: adozione.inizio, fine: null } });
      expect(await elenco("pagella", "padrino")).toHaveLength(3);
    });

    it("eliminata la pagella, spariscono anche i suoi dati", async () => {
      await chiama("patch", `/media/${id.vecchia}`).send({ pagella: DATI }).expect(204);
      await chiama("delete", `/media/${id.vecchia}`).expect(204);
      expect(await prisma.pagella.count({ where: { contenuto_id: id.vecchia! } })).toBe(0);
    });
  });

  describe("schede dei bambini per i volontari (VOL-02)", () => {
    const chiama = (metodo: "get" | "patch", rotta: string, chi: string) => request(http)[metodo](`/api/v1/bambini${rotta}`).set("Authorization", bearers.get(chi)!);

    it("ogni volontario cerca e legge, senza dati sensibili", async () => {
      const cognome = `Riservato${corsa}`;
      const tutore = `Tutore${corsa}`;
      const bambino = await prisma.bambino.update({ where: { codice }, data: { cognome, famiglia: { update: { genitore_tutore: tutore } } } });
      const { body } = await chiama("get", `/${codice}`, "volontario").expect(200);
      expect(body).toMatchObject({ codice, nome: bambino.nome, eta: expect.any(Number), stato: "attivo" });
      const elenco = await chiama("get", `?testo=${codice}`, "volontario").expect(200);
      expect(elenco.body.items).toEqual([body]);
      const dellaFamiglia = await chiama("get", `?testo=${body.codiceFamiglia}`, "volontario").expect(200);
      expect(dellaFamiglia.body.items.map((b: { codice: string }) => b.codice)).toContain(codice);
      const nascita = bambino.data_nascita.toISOString().slice(0, 10);
      for (const dato of [cognome, tutore, nascita]) expect(JSON.stringify(elenco.body)).not.toContain(dato);
      expect((await chiama("get", `?testo=${cognome}`, "volontario").expect(200)).body.totalItems).toBe(0); // né si scopre cercandolo
      expect(await prisma.registroModifiche.count({ where: { record_id: bambino.id, campo: "accesso", valore_nuovo: "scheda letta" } })).toBe(1);
    });

    it("solo il volontario abilitato aggiorna scuola, classe e storia, mai l'anagrafica (AC-02, AC-05)", async () => {
      await chiama("patch", `/${codice}`, "volontario").send({ classe: "P3" }).expect(403);
      const { body } = await chiama("patch", `/${codice}`, "volontario-abilitato").send({ scuola: "St. Mary Kasana", classe: "P3" }).expect(200);
      expect(body).toMatchObject({ scuola: "St. Mary Kasana", classe: "P3" });
      const svuotata = await chiama("patch", `/${codice}`, "volontario-abilitato").send({ classe: null }).expect(200);
      expect(svuotata.body).toMatchObject({ scuola: "St. Mary Kasana", classe: null });
      for (const vietato of [{ nome: "X" }, { dataNascita: "2016-01-01" }, { famigliaId: "x", classe: "P4" }]) {
        await chiama("patch", `/${codice}`, "volontario-abilitato").send(vietato).expect(403);
      }
      expect((await prisma.bambino.findUniqueOrThrow({ where: { codice } })).classe).toBeNull();
      await chiama("patch", "/BAM-NON-ESISTE", "volontario-abilitato").send({ classe: "P3" }).expect(404);
    });

    it("sostenitori e ospiti restano fuori", async () => {
      for (const chi of ["padrino", "ospite"]) {
        await chiama("get", "", chi).expect(403);
        await chiama("get", `/${codice}`, chi).expect(403);
      }
    });
  });
});
