import { randomBytes } from "node:crypto";
import type { Server } from "node:http";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { INestApplication } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { AppModule } from "../src/app.module";
import { configuraApp } from "../src/comune/configura-app";
import { PrismaService } from "../src/comune/database/prisma.service";
import { ElencoPasswordViolate } from "../src/moduli/accessi/applicazione/porte";
import { codiceTotp } from "../src/moduli/accessi/applicazione/totp";
import { CifraturaArgon2 } from "../src/moduli/accessi/infrastruttura/cifratura-argon2";
import { EmailDaInviare, InvioEmail } from "../src/moduli/notifiche/applicazione/invio-email";
import { firma } from "../src/moduli/media/dominio/firma";

// Richiede un PostgreSQL raggiungibile con DATABASE_URL e le migrazioni applicate.
// I file delle foto finiscono in una cartella temporanea; i dati sono fittizi.

class PostinoFinto extends InvioEmail {
  async invia(_email: EmailDaInviare): Promise<void> {}
}

const PASSWORD = "una-frase-lunga-e-sicura";
const corsa = randomBytes(4).toString("hex");
const indirizzo = (nome: string) => `${nome}.${corsa}@esempio.invalid`;
const PDF_VALIDO = Buffer.from("%PDF-1.4\n% modulo di prova\n%%EOF\n");
const PNG_DI_PROVA = Buffer.from("89504e470d0a1a0a0000000d49484452", "hex");

type Ruolo = "amministratore" | "volontario" | "sostenitore" | "ospite";

describe("media: foto con link firmati (FR-FOTO-01, NFR-08)", () => {
  let app: INestApplication;
  let http: Server;
  let prisma: PrismaService;
  let chiave: string;
  let cartellaFile: string;
  const segreti = new Map<string, string>();
  const emails = new Map<string, string>();
  const bearers = new Map<string, string>();
  const id: Record<string, string> = {};

  beforeAll(async () => {
    cartellaFile = await mkdtemp(path.join(os.tmpdir(), "effata-e2e-media-"));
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
    chiave = app.get(ConfigService).getOrThrow<string>("CHIAVE_LINK_FIRMATI");
    await creaDati();
  });

  afterAll(async () => {
    await app.close();
    await rm(cartellaFile, { recursive: true, force: true });
  });

  async function creaUtente(nome: string, ruoli: Ruolo[]): Promise<string> {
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
    return email;
  }

  // Accesso completo: al primo accesso attiva la verifica in due passaggi, poi chiede il codice.
  async function accedi(email: string): Promise<string> {
    const primo = await request(http).post("/api/v1/auth/accesso").send({ email, password: PASSWORD }).expect(200);
    // Sostenitori e ospiti non hanno la verifica in due passaggi: il token arriva subito.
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

  // Una famiglia con un bambino, un modulo con padrino e pubblicazione, e tre foto: una per ogni caso.
  async function creaDati() {
    const admin = await creaUtente("admin", ["amministratore"]);
    const adminBearer = await accedi(admin);
    bearers.set("admin", adminBearer);
    const { body: famiglia } = await request(http)
      .post("/api/v1/famiglie")
      .set("Authorization", adminBearer)
      .send({ genitoreTutore: "Mariam Akello", villaggio: "Lira", distretto: "Lira" })
      .expect(201);
    const bambino = await prisma.bambino.create({
      data: { famiglia_id: famiglia.id, nome: "Grace", data_nascita: new Date("2016-03-14"), villaggio: "Lira" },
    });
    id.bambino = bambino.id;
    await request(http)
      .post(`/api/v1/famiglie/${famiglia.id}/moduli-consenso`)
      .set("Authorization", adminBearer)
      .field("firmatoIl", "2026-12-20")
      .field("raccoltoDa", "Silvia")
      .field("padrino", "true")
      .field("pubblicazione", "true")
      .field("compleanno", "false")
      .field("salute", "false")
      .attach("scansione", PDF_VALIDO, { filename: "modulo.pdf", contentType: "application/pdf" })
      .expect(201);
    id.famiglia = famiglia.id;

    await mkdir(path.join(cartellaFile, "foto"), { recursive: true });
    const foto = async (nome: string, visibilita: "pubblica" | "riservata", nascosto: boolean) => {
      const percorso = `foto/${nome}-${corsa}.png`;
      await writeFile(path.join(cartellaFile, percorso), PNG_DI_PROVA);
      const riga = await prisma.contenuto.create({
        data: { bambino_id: bambino.id, autore_id: id.admin, tipo: "foto", visibilita, nascosto, percorso_file: percorso },
      });
      id[nome] = riga.id;
    };
    await foto("pubblica", "pubblica", false);
    await foto("riservata", "riservata", false);
    await foto("nascosta", "pubblica", true);

    // Chi guarda: il padrino ha un'adozione attiva; gli altri no.
    await creaUtente("padrino", ["sostenitore"]);
    await prisma.sostenitore.create({
      data: { utente_id: id.padrino, email: indirizzo("padrino-sostenitore"), nome: "Paolo" },
    }).then(async (sostenitore) => {
      await prisma.adozione.create({
        data: { sostenitore_id: sostenitore.id, bambino_id: bambino.id, importo_annuale_centesimi: 5000, inizio: new Date() },
      });
    });
    await creaUtente("altro-sostenitore", ["sostenitore"]);
    await creaUtente("ospite", ["ospite"]);
    await creaUtente("volontario", ["volontario"]);
    await creaUtente("volontario-abilitato", ["volontario"]);
    await prisma.permessoVolontario.create({ data: { utente_id: id["volontario-abilitato"], azione: "aggiorna_schede" } });
    for (const nome of ["padrino", "altro-sostenitore", "ospite", "volontario", "volontario-abilitato"]) {
      bearers.set(nome, await accedi(emails.get(nome)!));
    }
  }

  // Richiesta del link a una foto, con il token dell'utente indicato (fatto il login una volta sola in creaDati).
  function linkPer(nomeUtente: string, nomeFoto: string) {
    return request(http).get(`/api/v1/media/${id[nomeFoto]}`).set("Authorization", bearers.get(nomeUtente)!);
  }

  it("senza token non si ottiene nessun link", async () => {
    await request(http).get(`/api/v1/media/${id.pubblica}`).expect(401);
  });

  it("l'amministratore ottiene un link che scade dopo 10 minuti e legge il file", async () => {
    const { body } = await linkPer("admin", "pubblica").expect(200);
    const scade = Date.parse(body.scadeAlle);
    expect(scade - Date.now()).toBeGreaterThan(9 * 60 * 1000);
    expect(scade - Date.now()).toBeLessThanOrEqual(10 * 60 * 1000);
    const file = await request(http).get(body.url).buffer(true).parse(binario).expect(200);
    expect(file.headers["content-type"]).toContain("image/png");
    expect(file.headers["cache-control"]).toContain("no-store");
    expect(file.headers["content-disposition"]).toContain("inline");
    expect(Buffer.from(file.body).equals(PNG_DI_PROVA)).toBe(true);
  });

  it("un link con la firma manomessa non apre il file", async () => {
    const { body } = await linkPer("admin", "pubblica").expect(200);
    const manomesso = body.url.replace(/firma=(.)/, (_: string, c: string) => `firma=${c === "a" ? "b" : "a"}`);
    await request(http).get(manomesso).expect(403);
  });

  it("un link scaduto non apre il file, anche se la firma è giusta", async () => {
    const scadenza = Date.now() - 1000;
    const sigla = firma(id.pubblica, id.admin, scadenza, chiave);
    const query = new URLSearchParams({ chi: id.admin, scadenza: String(scadenza), firma: sigla });
    const risposta = await request(http).get(`/api/v1/media/${id.pubblica}/file?${query.toString()}`).expect(403);
    expect(JSON.stringify(risposta.body)).toContain("scaduto");
  });

  it("il volontario senza permesso non vede nemmeno la foto pubblica", async () => {
    await linkPer("volontario", "pubblica").expect(404);
  });

  it("il volontario abilitato a aggiornare le schede vede la foto pubblica, ma non la riservata", async () => {
    await linkPer("volontario-abilitato", "pubblica").expect(200);
    await linkPer("volontario-abilitato", "riservata").expect(404);
  });

  it("il volontario riapre le foto riservate che ha caricato lui, non le altre, le nascoste o le pagelle (FR-FOTO-01)", async () => {
    const crea = async (nome: string, dati: object = {}) => {
      const percorso = `foto/${nome}-${corsa}.png`;
      await writeFile(path.join(cartellaFile, percorso), PNG_DI_PROVA);
      id[nome] = (await prisma.contenuto.create({ data: { bambino_id: id.bambino, autore_id: id["volontario-abilitato"]!, tipo: "foto", visibilita: "riservata", percorso_file: percorso, ...dati } })).id;
    };
    await crea("sua");
    await crea("sua-nascosta", { nascosto: true });
    await crea("sua-pagella", { tipo: "pagella" });
    const { body } = await linkPer("volontario-abilitato", "sua").expect(200);
    await request(http).get(body.url).expect(200);
    for (const nome of ["riservata", "sua-nascosta", "sua-pagella"]) await linkPer("volontario-abilitato", nome).expect(404);
    await linkPer("volontario", "sua").expect(404);

    const { codice } = await prisma.bambino.update({ where: { id: id.bambino }, data: { codice: `BAM-${Date.now()}` } });
    const elenco = async (tipo: string) => (await request(http).get(`/api/v1/bambini/${codice}/contenuti?tipo=${tipo}`).set("Authorization", bearers.get("volontario-abilitato")!).expect(200)).body.items.map((i: { id: string }) => i.id).sort();
    expect(await elenco("foto")).toEqual([id.pubblica, id.sua].sort());
    expect(await elenco("pagella")).toEqual([]);
  });

  it("l'ospite vede solo la foto pubblica", async () => {
    await linkPer("ospite", "pubblica").expect(200);
    await linkPer("ospite", "riservata").expect(404);
    await linkPer("ospite", "nascosta").expect(404);
  });

  it("la foto riservata la vede il padrino, non un altro sostenitore", async () => {
    await linkPer("padrino", "riservata").expect(200);
    await linkPer("altro-sostenitore", "riservata").expect(404);
  });

  it("la foto nascosta la vede solo l'amministratore", async () => {
    await linkPer("admin", "nascosta").expect(200);
    await linkPer("padrino", "nascosta").expect(404);
  });

  it("ogni link richiesto e ogni lettura finiscono nel registro, con chi e cosa", async () => {
    const righe = await prisma.registroModifiche.findMany({
      where: { tabella: "contenuto", record_id: id.pubblica, utente_id: id.admin },
    });
    expect(righe.map((r) => r.valore_nuovo)).toEqual(expect.arrayContaining(["link richiesto", "file letto"]));
  });

  it("la revoca del padrino vale subito: la foto riservata non si vede più", async () => {
    await request(http)
      .post(`/api/v1/famiglie/${id.famiglia}/revoche`)
      .set("Authorization", bearers.get("admin")!)
      .send({ scopo: "padrino" })
      .expect(201);
    await linkPer("padrino", "riservata").expect(404);
    await linkPer("volontario-abilitato", "sua").expect(404); // vale anche per chi l'ha caricata
  });
});

// Il file della foto non è JSON: lo si legge come binario.
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- il tipo della risposta di supertest non espone lo stream
function binario(risposta: any, callback: (errore: Error | null, corpo: Buffer) => void) {
  const pezzi: Buffer[] = [];
  risposta.on("data", (pezzo: Buffer) => pezzi.push(pezzo));
  risposta.on("end", () => callback(null, Buffer.concat(pezzi)));
}
