import type { INestApplication } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { AppModule } from "../src/app.module";
import { PrismaService } from "../src/comune/database/prisma.service";
import { configuraApp } from "../src/comune/configura-app";
import { PUBBLICO_ACCESSO } from "../src/comune/sicurezza/identita";

// Il link diretto alla vetrina: chi ce l'ha entra, anche a porta chiusa e senza email (FR-REG-08, SOS-01 AC-11 e AC-12).
describe("Link diretto alla vetrina (e2e)", () => {
  const ROTTA = "/api/v1/impostazioni/link-vetrina";
  let app: INestApplication, http: ReturnType<INestApplication["getHttpServer"]>, prisma: PrismaService, amministratore: string, autore: string;
  const con = (token: string) => ({ Authorization: `Bearer ${token}` });
  const cookie = (r: request.Response) => (r.headers["set-cookie"] as unknown as string[]).map((c) => c.split(";")[0]).join("; ");
  const crea = async () => (await request(http).post(ROTTA).set(con(amministratore)).expect(201)).body as { indirizzo: string; scadeIl: string };
  const tokenDi = (indirizzo: string) => indirizzo.split("#")[1]!;
  const entra = (token: string) => request(http).post("/api/v1/auth/ospite/link").send({ token });
  const chiudi = () => prisma.impostazione.upsert({ where: { chiave: "accessi.aperti" }, create: { chiave: "accessi.aperti", valore: "no" }, update: { valore: "no" } });

  beforeAll(async () => {
    process.env.LIMITE_TENTATIVI_IP = "1000";
    app = (await Test.createTestingModule({ imports: [AppModule] }).compile()).createNestApplication();
    configuraApp(app);
    await app.init();
    http = app.getHttpServer();
    prisma = app.get(PrismaService);
    await chiudi();
    autore = (await prisma.utente.create({ data: { nome: "Prova", cognome: "Link", email: `link.${Date.now()}@esempio.invalid`, hash_password: "x", ruoli: { create: { ruolo: "amministratore" } } } })).id;
    amministratore = await app.get(JwtService).signAsync({ sub: autore, tipo: "utente", ruoli: ["amministratore"] }, { audience: PUBBLICO_ACCESSO, expiresIn: 900 });
  });
  afterAll(async () => {
    const miei = { link_vetrina: { creato_da_id: autore } };
    await prisma.carrello.deleteMany({ where: { ospite: miei } });
    await prisma.preferito.deleteMany({ where: { ospite: miei } });
    await prisma.sessione.deleteMany({ where: { ospite: miei } });
    await prisma.ospite.deleteMany({ where: miei });
    await prisma.linkVetrina.deleteMany({ where: { creato_da_id: autore } });
    await prisma.impostazione.deleteMany({ where: { chiave: "accessi.aperti" } });
    await app.close();
  });

  it("a porta chiusa apre la vetrina e l'area da ospite, ma non la gestione", async () => {
    const { indirizzo, scadeIl } = await crea();
    expect(indirizzo).toMatch(/\/entra#[\w-]{43}$/);
    const dentro = (await entra(tokenDi(indirizzo)).expect(200)).body.tokenAccesso as string;
    expect((await request(http).get("/api/v1/me").set(con(dentro)).expect(200)).body).toMatchObject({ tipo: "ospite", email: null, ruoli: ["ospite"], scadeIl });
    for (const rotta of ["richieste/vetrina", "categorie", "me/carrello", "me/preferiti"]) await request(http).get(`/api/v1/${rotta}`).set(con(dentro)).expect(200);
    for (const rotta of ["impostazioni", "impostazioni/link-vetrina", "famiglie", "utenti", "me/donazioni"]) await request(http).get(`/api/v1/${rotta}`).set(con(dentro)).expect(403);
  });

  it("ogni apertura è un ospite a sé, e la stessa persona può riaprire il link", async () => {
    const token = tokenDi((await crea()).indirizzo);
    const chi = async () => (await request(http).get("/api/v1/me").set(con((await entra(token).expect(200)).body.tokenAccesso)).expect(200)).body.id as string;
    expect(await chi()).not.toBe(await chi());
  });

  it("spento, non apre più e chi è dentro non rinnova la sessione", async () => {
    const token = tokenDi((await crea()).indirizzo);
    const rinnovata = await request(http).post("/api/v1/auth/rinnovo").set("Cookie", cookie(await entra(token).expect(200))).expect(200);
    await request(http).delete(ROTTA).set(con(amministratore)).expect(204);
    expect((await request(http).get(ROTTA).set(con(amministratore)).expect(200)).body).toEqual({ scadeIl: null });
    await entra(token).expect(400);
    await request(http).post("/api/v1/auth/rinnovo").set("Cookie", cookie(rinnovata)).expect(401);
  });

  it("un link nuovo spegne quello di prima; scaduto o inventato non apre", async () => {
    const primo = tokenDi((await crea()).indirizzo);
    const secondo = tokenDi((await crea()).indirizzo);
    await entra(primo).expect(400);
    await entra(secondo).expect(200);
    await prisma.linkVetrina.updateMany({ where: { creato_da_id: autore }, data: { scade_il: new Date(Date.now() - 1000) } });
    await entra(secondo).expect(400);
    await entra("inventato").expect(400);
  });

  it("lo crea solo l'amministratore, e nel database non c'è il link in chiaro", async () => {
    await request(http).post(ROTTA).expect(401);
    const token = tokenDi((await crea()).indirizzo);
    const ospite = (await entra(token).expect(200)).body.tokenAccesso as string;
    await request(http).post(ROTTA).set(con(ospite)).expect(403);
    await request(http).delete(ROTTA).set(con(ospite)).expect(403);
    expect(await prisma.linkVetrina.count({ where: { hash_token: token } })).toBe(0);
  });
});
