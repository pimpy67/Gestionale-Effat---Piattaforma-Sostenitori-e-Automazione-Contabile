import { randomBytes } from "node:crypto";
import type { Server } from "node:http";
import { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { AppModule } from "../src/app.module";
import { configuraApp } from "../src/comune/configura-app";
import { PrismaService } from "../src/comune/database/prisma.service";
import { EmailDaInviare, InvioEmail } from "../src/moduli/notifiche/applicazione/invio-email";

// Richiede un PostgreSQL raggiungibile con DATABASE_URL e le migrazioni applicate. Dati fittizi.
// Entra un ospite vero, con il link dell'email: sta in una tabella diversa dagli utenti.

class PostinoFinto extends InvioEmail {
  ultimo = "";
  async invia(email: EmailDaInviare): Promise<void> {
    this.ultimo = email.testo;
  }
}

const corsa = randomBytes(4).toString("hex");
const GIORNO = 24 * 60 * 60 * 1000;

describe("vetrina (SOS-03, FR-SOS-02)", () => {
  let app: INestApplication;
  let http: Server;
  let prisma: PrismaService;
  let bearer: string;
  let ospiteId: string;
  const postino = new PostinoFinto();
  const id: Record<string, string> = {};

  beforeAll(async () => {
    const modulo = await Test.createTestingModule({ imports: [AppModule] }).overrideProvider(InvioEmail).useValue(postino).compile();
    app = modulo.createNestApplication();
    configuraApp(app);
    await app.init();
    http = app.getHttpServer();
    prisma = app.get(PrismaService);

    const email = `ospite.${corsa}@esempio.invalid`;
    const chiedi = (richiesta: string) => request(http).post("/api/v1/auth/ospite").send({ email, presaVisioneInformativa: true, richiesta });
    await chiedi("https://esempio.invalid").expect(400);
    await chiedi("RIC-0042").expect(202);
    expect(postino.ultimo).toMatch(/\/ospite\?token=[^\s&]+&richiesta=RIC-0042\s/); // il link riporta alla richiesta (AC-02)
    const token = decodeURIComponent(postino.ultimo.match(/[?&]token=([^\s&]+)/)![1]!);
    const ingresso = await request(http).post("/api/v1/auth/ospite/accesso").send({ token }).expect(200);
    bearer = `Bearer ${ingresso.body.tokenAccesso}`;
    ospiteId = (await prisma.ospite.findFirstOrThrow({ where: { email } })).id;

    const capitolo = await prisma.capitolo.create({ data: { nome: `Vetrina ${corsa}` } });
    const categoria = async (nome: string) => (await prisma.categoria.create({ data: { nome: `${nome} ${corsa}`, tipo: "richiesta_personale", capitolo_id: capitolo.id } })).id;
    id.scuola = await categoria("Scuola");
    id.casa = await categoria("Casa");
    const autore = await prisma.utente.create({ data: { nome: "Anna", cognome: "Admin", email: `admin.${corsa}@esempio.invalid`, hash_password: "x" } });
    id.autore = autore.id;
  });

  afterAll(async () => {
    await app.close();
  });

  const cognome = `Okello${corsa}`;
  const tutore = `Mary${corsa}`;
  const villaggio = `Villaggio${corsa}`;
  let numero = parseInt(corsa, 16);

  async function crea(dati: { pubblicazione: boolean; stato?: "bozza" | "aperta" | "sostenuta" | "chiusa"; sostenutaIl?: Date; costo?: number; categoria?: string; perFamiglia?: boolean }) {
    const famiglia = await prisma.famiglia.create({
      data: {
        genitore_tutore: tutore,
        villaggio,
        distretto: "Lira",
        moduli_consenso: { create: { firmato_il: new Date("2026-12-01"), raccolto_da: "Prova", percorso_file: "moduli/prova.pdf", consenso_pubblicazione: dati.pubblicazione } },
      },
      include: { moduli_consenso: true },
    });
    const bambino = await prisma.bambino.create({ data: { famiglia_id: famiglia.id, nome: "Grace", cognome, data_nascita: new Date("2016-03-14"), villaggio } });
    const foto = async (visibilita: "pubblica" | "riservata") =>
      (await prisma.contenuto.create({ data: { bambino_id: bambino.id, autore_id: id.autore!, tipo: "foto", visibilita, percorso_file: `foto/${randomBytes(4).toString("hex")}.jpg` } })).id;
    const [seconda, copertina, diventataRiservata] = [await foto("pubblica"), await foto("pubblica"), await foto("riservata")];
    const richiesta = await prisma.richiesta.create({
      data: {
        codice: dati.stato === "bozza" ? null : `RIC-${++numero}`,
        categoria_id: dati.categoria ?? id.scuola!,
        ...(dati.perFamiglia ? { famiglia_id: famiglia.id } : { bambino_id: bambino.id }),
        titolo: "La scuola di Grace",
        storia: "Vuole studiare.",
        costo_centesimi: dati.costo ?? 18000,
        stato: dati.stato ?? "aperta",
        approvata_il: new Date(),
        sostenuta_il: dati.sostenutaIl,
        foto: { create: [copertina, diventataRiservata, seconda].map((contenuto_id, ordine) => ({ contenuto_id, ordine })) },
      },
    });
    return { codice: richiesta.codice!, moduloId: famiglia.moduli_consenso[0]!.id, copertina, seconda, diventataRiservata };
  }
  const leggi = (rotta: string) => request(http).get(`/api/v1${rotta}`).set("Authorization", bearer);

  it("l'ospite vede foto, storia, nome ed età, mai cognome, tutore, villaggio e data di nascita (AC-01)", async () => {
    const r = await crea({ pubblicazione: true });
    const { body } = await leggi(`/richieste/vetrina/${r.codice}`).expect(200);
    expect(body).toEqual({
      codice: r.codice,
      sostenuta: false,
      nome: "Grace",
      eta: expect.any(Number),
      titolo: "La scuola di Grace",
      storia: "Vuole studiare.",
      costoCentesimi: 18000,
      categoria: { id: id.scuola, nome: `Scuola ${corsa}` },
      fotoIds: [r.copertina, r.seconda],
    });
    const elenco = await leggi(`/richieste/vetrina?categoriaId=${id.scuola}&pageSize=100`).expect(200);
    expect(elenco.body.items).toContainEqual(body);
    for (const riservato of [cognome, tutore, villaggio, "2016-03-14"]) expect(JSON.stringify(elenco.body)).not.toContain(riservato);
    await request(http).get("/api/v1/richieste/vetrina").expect(401); // senza accesso (AC-02)
    await leggi("/richieste").expect(403); // la gestione resta chiusa
  });

  it("un ospite vero apre la foto pubblica e l'accesso resta nel registro (NFR-08)", async () => {
    const r = await crea({ pubblicazione: true });
    await leggi(`/media/${r.copertina}`).expect(200);
    await leggi(`/media/${r.diventataRiservata}`).expect(404);
    const righe = await prisma.registroModifiche.findMany({ where: { record_id: { in: [r.copertina, r.diventataRiservata] } } });
    expect(righe.map((x) => [x.record_id, x.ospite_id, x.utente_id, x.valore_nuovo])).toEqual([[r.copertina, ospiteId, null, "link richiesto"]]);
  });

  it("senza consenso, o dopo la revoca, restano solo nome ed età (AC-04)", async () => {
    const senza = await crea({ pubblicazione: false });
    const revocata = await crea({ pubblicazione: true });
    await prisma.moduloConsenso.update({ where: { id: revocata.moduloId }, data: { revoca_pubblicazione_il: new Date() } });
    for (const { codice } of [senza, revocata]) {
      expect((await leggi(`/richieste/vetrina/${codice}`).expect(200)).body).toMatchObject({ nome: "Grace", titolo: null, storia: null, fotoIds: [] });
    }
  });

  it("per una famiglia non dice il nome di nessuno", async () => {
    const r = await crea({ pubblicazione: true, perFamiglia: true });
    expect((await leggi(`/richieste/vetrina/${r.codice}`).expect(200)).body).toMatchObject({ nome: null, eta: null, titolo: "La scuola di Grace" });
  });

  it("mostra le aperte e le sostenute da poco, non bozze, chiuse e sostenute vecchie; filtra per tipo e costo (AC-01, AC-03)", async () => {
    const categoria = id.casa;
    const recente = await crea({ pubblicazione: true, categoria, stato: "sostenuta", sostenutaIl: new Date(Date.now() - 29 * GIORNO) });
    const vecchia = await crea({ pubblicazione: true, categoria, stato: "sostenuta", sostenutaIl: new Date(Date.now() - 31 * GIORNO) });
    const chiusa = await crea({ pubblicazione: true, categoria, stato: "chiusa" });
    await crea({ pubblicazione: true, categoria, stato: "bozza" });
    const cara = await crea({ pubblicazione: true, categoria, costo: 20001 });
    const giusta = await crea({ pubblicazione: true, categoria, costo: 20000 });

    const codici = async (filtri = "") => (await leggi(`/richieste/vetrina?categoriaId=${categoria}${filtri}`).expect(200)).body.items.map((r: { codice: string }) => r.codice);
    expect(await codici()).toEqual([giusta.codice, cara.codice, recente.codice]); // le sostenute in fondo
    expect(await codici("&costoMax=200")).toEqual([giusta.codice, recente.codice]);
    expect((await leggi(`/richieste/vetrina/${recente.codice}`).expect(200)).body.sostenuta).toBe(true);
    for (const { codice } of [vecchia, chiusa]) await leggi(`/richieste/vetrina/${codice}`).expect(404);
    await leggi("/richieste/vetrina?costoMax=tanto").expect(400);
  });
});
