import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import type { Ruolo } from "@prisma/client";
import request from "supertest";
import { AppModule } from "../src/app.module";
import { PrismaService } from "../src/comune/database/prisma.service";
import { configuraApp } from "../src/comune/configura-app";
import { CifraturaPassword, ElencoPasswordViolate } from "../src/moduli/accessi/applicazione/porte";
import { InvioEmail } from "../src/moduli/notifiche/applicazione/invio-email";

// Prima dell'apertura entrano solo gli amministratori e gli invitati (FR-REG-07, SOS-01 AC-09 e AC-10).
describe("Porta chiusa (e2e)", () => {
  const corsa = Date.now().toString(36);
  const PASSWORD = "una-password-di-prova-lunga";
  const inviate: { indirizzo: string; testo: string }[] = [];
  let app: INestApplication, http: ReturnType<INestApplication["getHttpServer"]>, prisma: PrismaService;
  const email = (nome: string) => `${nome}.${corsa}@esempio.invalid`;
  const imposta = (chiave: string, valore: string) => prisma.impostazione.upsert({ where: { chiave }, create: { chiave, valore }, update: { valore } });
  const manda = (rotta: string, corpo: object) => request(http).post(`/api/v1/auth/${rotta}`).send(corpo);
  const registra = (chi: string) => manda("registrazione", { nome: "Prova", cognome: "Porta", email: chi, password: PASSWORD, presaVisioneInformativa: true });
  const accedi = (chi: string) => manda("accesso", { email: chi, password: PASSWORD });
  const a = (chi: string) => inviate.filter((e) => e.indirizzo === chi);
  const codice = (chi: string) => /token=([\w-]+)/.exec(a(chi).at(-1)!.testo)![1]!;
  const cookie = (r: request.Response) => (r.headers["set-cookie"] as unknown as string[]).map((c) => c.split(";")[0]).join("; ");

  async function persona(nome: string, ruolo: Ruolo) {
    const hash_password = await app.get(CifraturaPassword).calcola(PASSWORD);
    await prisma.utente.create({ data: { nome: "Prova", cognome: "Porta", email: email(nome), email_confermata_il: new Date(), hash_password, ruoli: { create: { ruolo } } } });
    return email(nome);
  }

  beforeAll(async () => {
    process.env.LIMITE_TENTATIVI_IP = "1000";
    const modulo = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(InvioEmail)
      .useValue({ invia: async (e: { indirizzo: string; testo: string }) => void inviate.push(e) })
      .overrideProvider(ElencoPasswordViolate)
      .useValue({ contiene: async () => false })
      .compile();
    app = modulo.createNestApplication();
    configuraApp(app);
    await app.init();
    http = app.getHttpServer();
    prisma = app.get(PrismaService);
  });
  beforeEach(async () => {
    await imposta("accessi.aperti", "no");
    await imposta("accessi.invitati", "");
  });
  afterAll(async () => {
    await prisma.impostazione.deleteMany({ where: { chiave: { in: ["accessi.aperti", "accessi.invitati"] } } });
    await app.close();
  });

  it("dice a tutti se l'area è aperta", async () => {
    expect((await request(http).get("/api/v1/auth/apertura").expect(200)).body).toEqual({ aperta: false });
    await imposta("accessi.aperti", "si");
    expect((await request(http).get("/api/v1/auth/apertura").expect(200)).body).toEqual({ aperta: true });
  });

  it("chi non è invitato riceve la risposta di sempre, ma non nasce nulla e non parte nessuna email", async () => {
    const [chiuso, invitato] = [email("curioso"), email("invitato")];
    await imposta("accessi.invitati", invitato);
    const [no, si] = [await registra(chiuso).expect(202), await registra(invitato).expect(202)];
    expect(no.body).toEqual(si.body);
    const ospite = await manda("ospite", { email: chiuso, presaVisioneInformativa: true }).expect(202);
    expect(ospite.body).toEqual(si.body);
    expect(a(chiuso)).toHaveLength(0);
    expect(await prisma.utente.count({ where: { email: chiuso } })).toBe(0);
    expect(await prisma.ospite.count({ where: { email: chiuso } })).toBe(0);
    expect(a(invitato)).toHaveLength(1);
  });

  it("l'invitato si registra, conferma ed entra; tolto dall'elenco non rinnova più la sessione", async () => {
    const chi = email("ospitata");
    await imposta("accessi.invitati", chi.toUpperCase());
    await registra(chi).expect(202);
    const dentro = await manda("conferma-email", { token: codice(chi) }).expect(200);
    const rinnovata = await manda("rinnovo", {}).set("Cookie", cookie(dentro)).expect(200);
    await imposta("accessi.invitati", "");
    await manda("rinnovo", {}).set("Cookie", cookie(rinnovata)).expect(401);
    await accedi(chi).expect(403);
  });

  it("anche l'ospite entra solo se invitato, e il link già ricevuto non basta", async () => {
    const chi = email("ospite");
    await imposta("accessi.invitati", chi);
    await manda("ospite", { email: chi, presaVisioneInformativa: true }).expect(202);
    const token = codice(chi);
    await imposta("accessi.invitati", "");
    await manda("ospite/accesso", { token }).expect(403);
  });

  it("chi ha già un account resta fuori, con una spiegazione solo dopo la password giusta", async () => {
    const chi = await persona("sostenitrice", "sostenitore");
    expect((await accedi(chi).expect(403)).body.detail).toContain("Stiamo preparando");
    await manda("accesso", { email: chi, password: "un-altra-password-lunga" }).expect(401);
    expect((await prisma.utente.findUniqueOrThrow({ where: { email: chi } })).ultimo_accesso_il).toBeNull();
    await imposta("accessi.aperti", "si");
    await accedi(chi).expect(200);
  });

  it("l'amministratore passa sempre al codice dell'app", async () => {
    expect((await accedi(await persona("capo", "amministratore")).expect(200)).body.passaggio).toBe("attivazione");
  });
});
