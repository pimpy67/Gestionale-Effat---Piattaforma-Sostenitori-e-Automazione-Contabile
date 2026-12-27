import { randomBytes } from "node:crypto";
import type { Server } from "node:http";
import { INestApplication, INestApplicationContext } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import type { Ruolo } from "@prisma/client";
import request from "supertest";
import { AppModule } from "../src/app.module";
import { configuraApp } from "../src/comune/configura-app";
import { PrismaService } from "../src/comune/database/prisma.service";
import { Orologio } from "../src/comune/orologio/orologio";
import { ElencoPasswordViolate } from "../src/moduli/accessi/applicazione/porte";
import { ServizioSessioni } from "../src/moduli/accessi/applicazione/servizio-sessioni";
import { RepositoryUtenti } from "../src/moduli/accessi/dati/repository-utenti";
import { ServizioAdozioni } from "../src/moduli/donazioni/applicazione/servizio-adozioni";
import { EmailDaInviare, InvioEmail } from "../src/moduli/notifiche/applicazione/invio-email";
import { WorkerModule } from "../src/worker.module";

// Richiede un PostgreSQL raggiungibile con DATABASE_URL e le migrazioni applicate. Dati fittizi, email finte.
class PostinoFinto extends InvioEmail {
  readonly arrivate: EmailDaInviare[] = [];
  async invia(email: EmailDaInviare): Promise<void> {
    this.arrivate.push(email);
  }
  a = (indirizzo: string) => this.arrivate.filter((e) => e.indirizzo === indirizzo);
}
const corsa = randomBytes(4).toString("hex");
const ANNO = Number(new Date().toISOString().slice(0, 4));

describe("padrini storici inseriti a mano (AMM-09)", () => {
  let app: INestApplication;
  let worker: INestApplicationContext;
  let http: Server;
  let prisma: PrismaService;
  let admin: string;
  let famiglia: string;
  let categoria: string;
  let oggi: Date | null = null;
  let numero = parseInt(corsa, 16);
  const postino = new PostinoFinto();
  const indirizzo = (nome: string) => `${nome}.${++numero}@esempio.invalid`;

  beforeAll(async () => {
    process.env.LIMITE_TENTATIVI_IP = "1000";
    const modulo = await Test.createTestingModule({ imports: [AppModule] }).overrideProvider(InvioEmail).useValue(postino).overrideProvider(ElencoPasswordViolate).useValue({ contiene: async () => false }).compile();
    app = modulo.createNestApplication();
    configuraApp(app);
    await app.init();
    const altro = await Test.createTestingModule({ imports: [WorkerModule] }).overrideProvider(InvioEmail).useValue(postino).overrideProvider(Orologio).useValue({ adesso: () => oggi ?? new Date() }).compile();
    altro.useLogger(false);
    worker = await altro.init();
    http = app.getHttpServer();
    prisma = app.get(PrismaService);
    admin = (await persona("Anna", "amministratore")).bearer;
    famiglia = (await prisma.famiglia.create({ data: { genitore_tutore: `Mary ${corsa}`, villaggio: "Ayago", distretto: "Lira" } })).id;
    await prisma.moduloConsenso.create({ data: { famiglia_id: famiglia, firmato_il: new Date("2026-01-01"), raccolto_da: "Prova", percorso_file: "x.pdf", consenso_padrino: true } });
    const capitolo = await prisma.capitolo.create({ data: { nome: `Padrini ${corsa}` } });
    categoria = (await prisma.categoria.create({ data: { nome: `Adozione ${corsa}`, tipo: "richiesta_personale", capitolo_id: capitolo.id, costo_listino_centesimi: 18000, adozione: true } })).id;
  });
  afterEach(() => {
    oggi = null;
  });
  afterAll(async () => {
    await worker.close();
    await app.close();
  });

  async function persona(nome: string, ruolo: Ruolo = "simpatizzante", email = indirizzo(nome.toLowerCase()), confermata = true) {
    const { id } = await prisma.utente.create({ data: { nome, cognome: "Rossi", email, email_confermata_il: confermata ? new Date() : null, hash_password: "x", ruoli: { create: [{ ruolo }] } } });
    const { tokenAccesso } = await app.get(ServizioSessioni).apriPerUtente((await app.get(RepositoryUtenti).trovaPerId(id))!);
    return { id, email, bearer: `Bearer ${tokenAccesso}` };
  }
  const bambino = (dati = {}) => prisma.bambino.create({ data: { codice: `BAM-${++numero}`, nome: "Grace", cognome: "Segreto", data_nascita: new Date("2018-05-09"), famiglia_id: famiglia, villaggio: "Ayago", ...dati } });
  const chiama = (metodo: "get" | "post" | "patch", rotta: string, bearer: string, corpo?: object) => request(http)[metodo](`/api/v1/${rotta}`).set("Authorization", bearer).send(corpo);
  const cognome = () => `Prova${++numero}`;
  const aggiungi = async (dati: object = {}) => (await chiama("post", "sostenitori", admin, { nome: "Piero", cognome: cognome(), ...dati }).expect(201)).body;
  const abbina = (sostenitoreId: string, codiceBambino: string, altro: object = {}) =>
    chiama("post", "abbinamenti", admin, { sostenitoreId, codiceBambino, dal: 2021, ultimoAnnoPagato: ANNO, importoCentesimi: 18000, confermatoDallaReferente: true, ...altro });

  it("si aggiunge anche senza email; doppioni ed email già presenti si fermano", async () => {
    const [chi, email] = [cognome(), indirizzo("piero")];
    const padrino = await aggiungi({ cognome: chi, telefono: " ", indizi: "Grace di Ayago" });
    expect(padrino).toMatchObject({ nome: "Piero", email: null, telefono: null, indizi: "Grace di Ayago", registrato: false, bambini: [] });
    const { body } = await chiama("post", "sostenitori", admin, { nome: "piero", cognome: chi.toUpperCase(), email }).expect(409);
    expect(body.detail).toContain("senza email");
    await aggiungi({ cognome: chi, email: email.toUpperCase(), confermaDoppione: true });
    expect((await chiama("post", "sostenitori", admin, { nome: "Altro", cognome: cognome(), email }).expect(400)).body.errors).toMatchObject([{ campo: "email" }]);
    await chiama("patch", `sostenitori/${padrino.id}`, admin, { email }).expect(400);
    await chiama("post", "sostenitori", admin, { nome: " ", cognome: "Rossi" }).expect(400);
    const trovati = async (q: string) => (await chiama("get", `abbinamenti?testo=${chi}${q}`, admin).expect(200)).body.totalItems;
    expect(await trovati("")).toBe(2);
  });

  it("l'abbinamento crea l'adozione e toglie entrambi dalle liste (AC-04)", async () => {
    const [padrino, b] = [await aggiungi(), await bambino({ cognome: `Lista${corsa}` })];
    const r = await prisma.richiesta.create({ data: { codice: `RIC-${++numero}`, categoria_id: categoria, bambino_id: b.id, titolo: "Adozione", storia: "Prova", costo_centesimi: 18000, stato: "aperta" } });
    const liberi = async () => (await chiama("get", `abbinamenti/bambini?testo=Lista${corsa}`, admin).expect(200)).body.items;
    const senza = async () => (await chiama("get", `abbinamenti?testo=${padrino.cognome}`, admin).expect(200)).body.totalItems;
    expect(await liberi()).toMatchObject([{ codice: b.codice, inVetrina: true }]);
    expect(await senza()).toBe(1);
    expect((await abbina(padrino.id, b.codice!, { confermatoDallaReferente: false }).expect(400)).body.errors).toMatchObject([{ campo: "confermatoDallaReferente" }]);
    await abbina(padrino.id, b.codice!, { ultimoAnnoPagato: ANNO - 2 }).expect(400);
    expect((await abbina(padrino.id, b.codice!, { ultimoAnnoPagato: ANNO - 1 }).expect(201)).body.bambini).toEqual([{ codice: b.codice, nome: "Grace" }]);
    expect([await liberi(), await senza()]).toEqual([[], 0]);
    const adozione = await prisma.adozione.findFirstOrThrow({ where: { bambino_id: b.id }, include: { annualita: { orderBy: { anno: "asc" } } } });
    expect(adozione).toMatchObject({ stato: "attiva", richiesta_id: null, inizio: new Date("2021-01-01") });
    expect(adozione.annualita.map((a) => [a.anno, a.stato])).toEqual([[ANNO - 1, "pagata"], [ANNO, "in_attesa"]]);
    expect((await prisma.richiesta.findUniqueOrThrow({ where: { id: r.id } })).stato).toBe("chiusa");
    // Una bozza rimasta indietro non torna in vetrina.
    const bozza = await prisma.richiesta.create({ data: { categoria_id: categoria, bambino_id: b.id, titolo: "Adozione", storia: "Prova", costo_centesimi: 18000 } });
    expect((await chiama("post", `richieste/${bozza.id}/approvazione`, admin).expect(409)).body.detail).toContain("già un padrino");
    const { items } = (await chiama("get", "adozioni?stato=attiva&pageSize=100", admin).expect(200)).body;
    expect(items).toContainEqual(expect.objectContaining({ codiceBambino: b.codice, email: null }));
  });

  it("due abbinamenti insieme sullo stesso bambino: ne passa uno solo (FR-ADO-01)", async () => {
    const [uno, due, b, uscito] = [await aggiungi(), await aggiungi(), await bambino(), await bambino({ stato: "uscito", uscito_il: new Date("2026-01-01"), motivo_uscita: "Prova" })];
    const esiti = await Promise.all([abbina(uno.id, b.codice!), abbina(due.id, b.codice!)]);
    expect(esiti.map((e) => e.status).sort()).toEqual([201, 409]);
    await abbina(uno.id, uscito.codice!).expect(409);
    await abbina(uno.id, "BAM-0000").expect(404);
  });

  it("quando si registra e conferma l'email ritrova il suo bambino (AC-04, AC-05, SOS-07 AC-07)", async () => {
    const [email, b] = [indirizzo("sara"), await bambino()];
    const padrino = await aggiungi({ email });
    await request(http).post("/api/v1/auth/registrazione").send({ nome: "Sara", cognome: "Verdi", email, password: "una-frase-lunga-e-sicura", presaVisioneInformativa: true }).expect(202);
    const collegato = async () => (await prisma.sostenitore.findUniqueOrThrow({ where: { id: padrino.id } })).utente_id !== null;
    expect(await collegato()).toBe(false); // finché non conferma, l'email non è una prova
    const token = decodeURIComponent(postino.a(email).at(-1)!.testo.match(/[?&]token=([^\s&]+)/)![1]!);
    const { body } = await request(http).post("/api/v1/auth/conferma-email").send({ token }).expect(200);
    const sara = `Bearer ${body.tokenAccesso}`;
    expect(await collegato()).toBe(true);
    expect((await chiama("get", "me", sara).expect(200)).body.ruoli).toEqual(["sostenitore"]);
    expect((await chiama("get", "me/sostegni", sara).expect(200)).body).toMatchObject({ bambinoDaTrovare: true, adozioni: [] });
    await abbina(padrino.id, b.codice!).expect(201);
    expect((await chiama("get", "me/sostegni", sara).expect(200)).body).toMatchObject({ bambinoDaTrovare: false, adozioni: [{ codiceBambino: b.codice, consensoFoto: true }] });
    await chiama("get", `bambini/${b.codice}/contenuti`, sara).expect(200);
    await chiama("patch", `sostenitori/${padrino.id}`, admin, { nome: "Altro" }).expect(409); // adesso i dati sono suoi
  });

  it("chi ha già un account si collega subito, ma solo se l'email è confermata", async () => {
    const [gia, mai] = [await persona("Gia"), await persona("Mai", "simpatizzante", undefined, false)];
    expect(await aggiungi({ email: gia.email })).toMatchObject({ registrato: true });
    expect(await aggiungi({ email: mai.email })).toMatchObject({ registrato: false });
    // L'email si scopre dopo.
    const [dopo, padrino] = [await persona("Dopo"), await aggiungi()];
    expect((await chiama("patch", `sostenitori/${padrino.id}`, admin, { email: dopo.email }).expect(200)).body).toMatchObject({ registrato: true, email: dopo.email });
    // Ha già donato dal gestionale: resta una persona sola, con i suoi dati.
    const email = indirizzo("dona");
    const { id } = await prisma.sostenitore.create({ data: { nome: "Dona", cognome: "Suo", email } });
    expect(await aggiungi({ email, indizi: "Peter" })).toMatchObject({ id, nome: "Dona", cognome: "Suo", indizi: "Peter" });
  });

  it("i promemoria del rinnovo vanno solo a chi ha un account; le annualità si aprono per tutti", async () => {
    const [email, conAccount] = [indirizzo("solo"), await persona("Con")];
    const [senza, registrato] = [await aggiungi({ email }), await aggiungi({ email: conAccount.email })];
    const [b1, b2] = [await bambino(), await bambino()];
    await abbina(senza.id, b1.codice!).expect(201);
    await abbina(registrato.id, b2.codice!).expect(201);
    oggi = new Date(`${ANNO}-12-02T11:00:00Z`);
    await worker.get(ServizioAdozioni).controlla();
    expect(postino.a(email)).toEqual([]);
    expect(postino.a(conAccount.email).map((e) => e.modello)).toEqual(["promemoria-rinnovo"]);
    expect(await prisma.annualitaAdozione.count({ where: { anno: ANNO + 1, adozione: { bambino_id: { in: [b1.id, b2.id] } } } })).toBe(2);
  });

  it("solo l'amministratore importa e abbina (AC-06)", async () => {
    for (const ruolo of ["volontario", "sostenitore"] as const) {
      const { bearer } = await persona("Altri", ruolo);
      for (const rotta of ["abbinamenti", "abbinamenti/bambini"]) await chiama("get", rotta, bearer).expect(403);
      await chiama("post", "abbinamenti", bearer, {}).expect(403);
      await chiama("post", "sostenitori", bearer, {}).expect(403);
    }
  });
});
