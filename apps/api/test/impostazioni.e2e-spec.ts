import { randomBytes } from "node:crypto";
import type { Server } from "node:http";
import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import type { Ruolo } from "@prisma/client";
import request from "supertest";
import { AppModule } from "../src/app.module";
import { configuraApp } from "../src/comune/configura-app";
import { PrismaService } from "../src/comune/database/prisma.service";
import { CifraturaSegreti } from "../src/comune/sicurezza/cifratura-segreti";
import { ServizioSessioni } from "../src/moduli/accessi/applicazione/servizio-sessioni";
import { RepositoryUtenti } from "../src/moduli/accessi/dati/repository-utenti";
import { PREDEFINITE } from "../src/moduli/impostazioni/dominio/impostazioni";
import { RepositoryImpostazioni } from "../src/moduli/impostazioni/dati/repository-impostazioni";
import { InvioEmail } from "../src/moduli/notifiche/applicazione/invio-email";
import { RepositoryEmail } from "../src/moduli/notifiche/dati/repository-email";
import { email } from "../src/moduli/notifiche/dominio/modelli";
import { RiepilogoBozze } from "../src/moduli/richieste/applicazione/riepilogo-bozze";
import { RepositoryRichieste } from "../src/moduli/richieste/dati/repository-richieste";
import { CodaLavori } from "../src/comune/coda/coda-lavori";
import { ConfigService } from "@nestjs/config";

// Le impostazioni valgono per tutto il database: alla fine tornano quelle predefinite. Dati fittizi.
const corsa = randomBytes(4).toString("hex");

describe("impostazioni (AMM-08, FR-IMP-01)", () => {
  let app: INestApplication;
  let http: Server;
  let prisma: PrismaService;
  let numero = 0;
  let admin: { id: string; bearer: string };
  let volontario: { id: string; bearer: string };
  let mario: { id: string; bearer: string };

  const pulisci = () => prisma.impostazione.deleteMany({ where: { chiave: { not: "bot.token" } } });
  beforeAll(async () => {
    app = (await Test.createTestingModule({ imports: [AppModule] }).compile()).createNestApplication();
    configuraApp(app);
    await app.init();
    http = app.getHttpServer();
    prisma = app.get(PrismaService);
    [admin, volontario, mario] = [await persona("amministratore"), await persona("volontario"), await persona("sostenitore")]; // entrano prima di richiudere la porta
    await pulisci();
  });
  afterEach(pulisci);
  afterAll(() => app?.close());

  async function persona(ruolo: Ruolo) {
    const { id } = await prisma.utente.create({ data: { nome: "Prova", cognome: corsa, email: `i${++numero}.${corsa}@esempio.invalid`, email_confermata_il: new Date(), hash_password: "x", ruoli: { create: { ruolo } } } });
    return { id, bearer: `Bearer ${(await app.get(ServizioSessioni).apriPerUtente((await app.get(RepositoryUtenti).trovaPerId(id))!)).tokenAccesso}` };
  }
  const chiama = (metodo: "get" | "patch" | "delete", rotta = "", chi = admin) => request(http)[metodo](`/api/v1/impostazioni${rotta}`).set("Authorization", chi.bearer);
  const salva = (valori: Record<string, string>) => chiama("patch").send({ valori: Object.entries(valori).map(([chiave, valore]) => ({ chiave, valore })) });
  const leggi = () => app.get(RepositoryImpostazioni).leggi();

  it("solo l'amministratore le apre e le cambia (AC-06)", async () => {
    for (const chi of [volontario, mario]) {
      await chiama("get", "", chi).expect(403);
      await chiama("patch", "", chi).send({ valori: [{ chiave: "ospite.durata", valore: "9" }] }).expect(403);
      await chiama("get", "/email", chi).expect(403);
      await chiama("patch", "/email/conferma-email", chi).send({ oggetto: "x", testo: "{{link}}" }).expect(403);
      await chiama("delete", "/email/conferma-email", chi).expect(403);
    }
    await request(http).get("/api/v1/impostazioni").expect(401);
    expect(await leggi()).toEqual(PREDEFINITE);
  });

  it("un cambio vale subito e resta nel registro con chi, prima e dopo (AC-05)", async () => {
    const { body } = await salva({ "bonifico.decadenza": "45", "bonifico.promemoria": "7" }).expect(200);
    expect(body.find((i: { chiave: string }) => i.chiave === "bonifico.decadenza")).toMatchObject({ valore: "45", predefinito: "30", minimo: 3, massimo: 180 });
    expect((await leggi()).bonificoDecadenza).toBe(45);
    const righe = await prisma.registroModifiche.findMany({ where: { utente_id: admin.id, tabella: "impostazione" } });
    expect(righe).toHaveLength(1); // il promemoria non è cambiato
    expect(righe[0]).toMatchObject({ campo: "bonifico.decadenza", valore_precedente: "30", valore_nuovo: "45" });
  });

  it("rifiuta tutto se un valore non va, se due non stanno insieme o se il dato è protetto (AC-02)", async () => {
    const campi = async (valori: Record<string, string>) => {
      const { body } = await salva(valori).expect(400);
      expect(await leggi()).toEqual(PREDEFINITE);
      return JSON.stringify(body);
    };
    expect(await campi({ "ospite.durata": "9", "bonifico.decadenza": "0" })).toContain("bonifico.decadenza");
    expect(await campi({ "bonifico.promemoria": "40" })).toContain("prima dell'annullamento");
    expect(await campi({ "sostenitore.cognome": "si" })).toContain("sostenitore.cognome");
    expect(await campi({ "bot.token": "rubato" })).toContain("bot.token");
  });

  it("il cognome arriva al volontario solo se l'amministratore lo decide (FR-RUO-04)", async () => {
    const codice = `BAM-9${String(parseInt(corsa.slice(0, 5), 16)).padStart(7, "0")}`;
    const famiglia = await prisma.famiglia.create({ data: { genitore_tutore: "Prova", villaggio: "Prova", distretto: "Mukono" } });
    await prisma.bambino.create({ data: { codice, nome: "Grace", cognome: `Nakato${corsa}`, data_nascita: new Date("2018-05-10"), villaggio: "Prova", famiglia_id: famiglia.id } });
    const scheda = (chi: { bearer: string }) => request(http).get(`/api/v1/bambini/${codice}`).set("Authorization", chi.bearer).expect(200);
    const cerca = async () => (await request(http).get(`/api/v1/bambini?testo=nakato${corsa}`).set("Authorization", volontario.bearer).expect(200)).body.totalItems;
    expect([(await scheda(volontario)).body.cognome, (await scheda(admin)).body.cognome, await cerca()]).toEqual([null, `Nakato${corsa}`, 0]);
    await salva({ "volontario.cognome": "si" }).expect(200);
    expect([(await scheda(volontario)).body.cognome, await cerca()]).toEqual([`Nakato${corsa}`, 1]);
  });

  it("il sostenitore vede scuola e storia come deciso; cognome mai (FR-RUO-04)", async () => {
    const storia = `Grace va a scuola a piedi. ${"Le piace leggere. ".repeat(30)}Fine.`;
    const famiglia = await prisma.famiglia.create({ data: { genitore_tutore: "Prova", villaggio: "Prova", distretto: "Mukono" } });
    const bambino = await prisma.bambino.create({ data: { nome: "Grace", cognome: "Segreto", data_nascita: new Date("2018-05-10"), villaggio: "Prova", scuola: "Bright School", classe: "P3", storia, famiglia_id: famiglia.id } });
    const sostenitore = await prisma.sostenitore.create({ data: { nome: "Mario", cognome: corsa, utente_id: mario.id } });
    await prisma.adozione.create({ data: { sostenitore_id: sostenitore.id, bambino_id: bambino.id, importo_annuale_centesimi: 18000, inizio: new Date("2026-01-01") } });
    const adozione = async () => {
      const { body } = await request(http).get("/api/v1/me/sostegni").set("Authorization", mario.bearer).expect(200);
      expect(JSON.stringify(body)).not.toContain("Segreto");
      return body.adozioni[0];
    };
    const prima = await adozione();
    expect(prima).toMatchObject({ scuola: "Bright School", classe: "P3" });
    expect(prima.storia.length).toBeLessThanOrEqual(300);
    await salva({ "sostenitore.scuola": "no", "sostenitore.storia": "completa" }).expect(200);
    expect(await adozione()).toMatchObject({ scuola: null, classe: null, storia });
    await salva({ "sostenitore.storia": "no" }).expect(200);
    expect((await adozione()).storia).toBeNull();
  });

  it("il testo riscritto vale dalle email dopo, e si può tornare a quello iniziale", async () => {
    const inviate: { oggetto: string; testo: string }[] = [];
    const spia = jest.spyOn(app.get(RepositoryEmail, { strict: false }), "registraInCoda").mockImplementation(async (e, cifrata) => {
      expect(cifrata).not.toContain(e.testo);
      inviate.push({ oggetto: e.oggetto, testo: e.testo });
    });
    const invia = () => app.get(InvioEmail, { strict: false }).invia({ indirizzo: "x@esempio.invalid", destinatario: { utenteId: admin.id }, ...email("conferma-email", { nome: "Lia", link: "https://esempio.invalid/1" }) });
    const senzaLink = await chiama("patch", "/email/conferma-email").send({ oggetto: "Ciao", testo: "Senza collegamento" }).expect(400);
    expect(JSON.stringify(senzaLink.body)).toContain("{{link}}");
    await chiama("patch", "/email/inventata").send({ oggetto: "x", testo: "x" }).expect(404);
    await chiama("patch", "/email/toString").send({ oggetto: "x", testo: "x" }).expect(404);

    const { body } = await chiama("patch", "/email/conferma-email").send({ oggetto: "Benvenuta {{nome}}", testo: "Apri\r\n{{link}}" }).expect(200);
    expect(body).toMatchObject({ modificato: true, testo: "Apri\n{{link}}" });
    await invia();
    expect((await chiama("delete", "/email/conferma-email").expect(200)).body.modificato).toBe(false);
    await invia();
    spia.mockRestore();
    expect(inviate[0]).toEqual({ oggetto: "Benvenuta Lia", testo: "Apri\nhttps://esempio.invalid/1" });
    expect(inviate[1]!.oggetto).toBe("Conferma la tua email per entrare in Effatà");
    expect((await chiama("get", "/email").expect(200)).body.every((e: { modificato: boolean }) => !e.modificato)).toBe(true);
    expect(await prisma.registroModifiche.count({ where: { utente_id: admin.id, campo: "email.conferma-email" } })).toBe(2);
    expect(app.get(CifraturaSegreti, { strict: false })).toBeDefined();
  });

  it("ogni mattina l'elenco delle bozze va agli amministratori, senza nomi né storie; si può spegnere", async () => {
    const capitolo = await prisma.capitolo.upsert({ where: { nome: "Prova" }, create: { nome: "Prova" }, update: {} });
    const categoria = await prisma.categoria.create({ data: { nome: `Carrozzina ${corsa}`, tipo: "richiesta_personale", capitolo_id: capitolo.id } });
    const famiglia = await prisma.famiglia.create({ data: { genitore_tutore: "Prova", villaggio: "Prova", distretto: "Mukono" } });
    const bozza = (nota_rimando: string | null) => prisma.richiesta.create({ data: { categoria_id: categoria.id, famiglia_id: famiglia.id, titolo: "Per Joseph", storia: "Storia riservata", costo_centesimi: 20000, nota_rimando } });
    const { totale } = await app.get(RepositoryRichieste).daApprovare(1);
    const ids = [(await bozza(null)).id, (await bozza("Da correggere")).id];
    expect((await app.get(RepositoryRichieste).daApprovare(1)).totale).toBe(totale + 1);

    const inviate: { indirizzo: string; oggetto: string; testo: string }[] = [];
    const posta = { invia: async (e: never) => void inviate.push(e) } as unknown as InvioEmail;
    const riepilogo = new RiepilogoBozze({} as CodaLavori, app.get(RepositoryRichieste), posta, app.get(RepositoryImpostazioni), app.get(ConfigService));
    await riepilogo.manda();
    const mia = inviate.find((e) => e.indirizzo.startsWith("i1."));
    expect(mia!.oggetto).toBe(`Richieste da approvare: ${totale + 1}`);
    expect(mia!.testo).toContain("/amministrazione/richieste");
    expect(mia!.testo).not.toMatch(/Joseph|riservata/);
    expect(inviate.some((e) => e.indirizzo.startsWith("i2.") || e.indirizzo.startsWith("i3."))).toBe(false);

    inviate.length = 0;
    await salva({ "avvisi.bozze": "no" }).expect(200);
    expect([await riepilogo.manda(), inviate.length]).toEqual([0, 0]);
    await prisma.richiesta.deleteMany({ where: { id: { in: ids } } });
  });
});
