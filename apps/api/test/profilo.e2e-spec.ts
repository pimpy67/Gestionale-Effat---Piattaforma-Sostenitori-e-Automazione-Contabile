import { randomBytes } from "node:crypto";
import type { Server } from "node:http";
import { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import type { Ruolo } from "@prisma/client";
import request from "supertest";
import { AppModule } from "../src/app.module";
import { configuraApp } from "../src/comune/configura-app";
import { PrismaService } from "../src/comune/database/prisma.service";
import { ElencoPasswordViolate } from "../src/moduli/accessi/applicazione/porte";
import { ServizioSessioni } from "../src/moduli/accessi/applicazione/servizio-sessioni";
import { codiceTotp } from "../src/moduli/accessi/applicazione/totp";
import { RepositoryUtenti } from "../src/moduli/accessi/dati/repository-utenti";
import { CifraturaArgon2 } from "../src/moduli/accessi/infrastruttura/cifratura-argon2";
import { EmailDaInviare, InvioEmail } from "../src/moduli/notifiche/applicazione/invio-email";

// Richiede un PostgreSQL raggiungibile con DATABASE_URL e le migrazioni applicate. Dati fittizi, email finte.
class PostinoFinto extends InvioEmail {
  readonly arrivate: EmailDaInviare[] = [];
  async invia(email: EmailDaInviare): Promise<void> {
    this.arrivate.push(email);
  }
  a = (indirizzo: string) => this.arrivate.filter((e) => e.indirizzo === indirizzo);
  token(indirizzo: string): string {
    return decodeURIComponent(this.a(indirizzo).at(-1)!.testo.match(/[?&]token=([^\s&]+)/)![1]!);
  }
}
const PASSWORD = "una-frase-lunga-e-sicura";
const corsa = randomBytes(4).toString("hex");

describe("profilo e dati sensibili (SOS-09)", () => {
  let app: INestApplication;
  let http: Server;
  let prisma: PrismaService;
  let hash: string;
  const postino = new PostinoFinto();
  let persone = 0;
  const nuovo = (nome: string) => `${nome}.${++persone}.${corsa}@esempio.invalid`;

  beforeAll(async () => {
    process.env.LIMITE_TENTATIVI_IP = "1000";
    process.env.LIMITE_TENTATIVI_EMAIL = "1000";
    const modulo = await Test.createTestingModule({ imports: [AppModule] }).overrideProvider(InvioEmail).useValue(postino).overrideProvider(ElencoPasswordViolate).useValue({ contiene: async () => false }).compile();
    app = modulo.createNestApplication();
    configuraApp(app);
    await app.init();
    http = app.getHttpServer();
    prisma = app.get(PrismaService);
    hash = await new CifraturaArgon2().calcola(PASSWORD);
  });
  afterAll(async () => {
    await app.close();
  });

  async function persona(nome: string, { ruolo = "simpatizzante" as Ruolo, dona = false } = {}) {
    const email = nuovo(nome.toLowerCase());
    const anagrafica = dona ? { sostenitore: { create: { nome, cognome: "Rossi", email } } } : {};
    const utente = await prisma.utente.create({ data: { nome, cognome: "Rossi", email, email_confermata_il: new Date(), hash_password: hash, ruoli: { create: [{ ruolo }] }, ...anagrafica } });
    const { tokenAccesso } = await app.get(ServizioSessioni).apriPerUtente((await app.get(RepositoryUtenti).trovaPerId(utente.id))!);
    return { id: utente.id, email, bearer: `Bearer ${tokenAccesso}` };
  }
  const chiama = (metodo: "get" | "post" | "patch", rotta: string, bearer: string, corpo?: object) => request(http)[metodo](`/api/v1/${rotta}`).set("Authorization", bearer).send(corpo);
  const accedi = (email: string) => request(http).post("/api/v1/auth/accesso").send({ email, password: PASSWORD });
  const conferma = (token: string) => request(http).post("/api/v1/auth/cambio-email/conferma").send({ token });

  it("le comunicazioni a scelta valgono da subito e ognuno vede solo le sue (AC-01, AC-06)", async () => {
    const [anna, bruno] = [await persona("Anna"), await persona("Bruno")];
    const leggi = async (chi: { bearer: string }) => (await chiama("get", "me/preferenze", chi.bearer).expect(200)).body;
    expect(await leggi(anna)).toEqual({ novita: true, promemoria: true, newsletter: false });
    await chiama("patch", "me/preferenze", anna.bearer, { promemoria: false, newsletter: true }).expect(200, { novita: true, promemoria: false, newsletter: true });
    await chiama("patch", "me/preferenze", anna.bearer, { newsletter: false }).expect(200, { novita: true, promemoria: false, newsletter: false });
    await chiama("patch", "me/preferenze", anna.bearer, { promemoria: true }).expect(200, { novita: true, promemoria: true, newsletter: false });
    // Ogni scelta resta con la sua data: è la prova del consenso e della revoca.
    const righe = await prisma.consenso.findMany({ where: { utente_id: anna.id }, orderBy: { creato_il: "asc" } });
    expect(righe.map((r) => [r.tipo, r.revocato_il !== null])).toEqual([["promemoria", true], ["newsletter", true], ["promemoria", false]]);
    expect(await leggi(bruno)).toEqual({ novita: true, promemoria: true, newsletter: false });
    await Promise.all([1, 2, 3].map(() => chiama("patch", "me/preferenze", bruno.bearer, { newsletter: true }).expect(200)));
    expect(await prisma.consenso.count({ where: { utente_id: bruno.id } })).toBe(1);
    await chiama("patch", "me/preferenze", bruno.bearer, { utenteId: anna.id, newsletter: true }).expect(400);
    await request(http).get("/api/v1/me/preferenze").expect(401);
  });

  it("cambio email: link sulla nuova, avviso alla vecchia, e fino alla conferma vale la vecchia (AC-02)", async () => {
    const chi = await persona("Carla", { dona: true });
    const email = nuovo("carla.nuova");
    expect((await chiama("post", "me/email", chi.bearer, { email, password: "sbagliata" }).expect(400)).body.errors).toMatchObject([{ campo: "password" }]);
    expect((await chiama("post", "me/email", chi.bearer, { email: chi.email, password: PASSWORD }).expect(400)).body.errors).toMatchObject([{ campo: "email" }]);
    expect(postino.a(chi.email)).toEqual([]);
    await chiama("post", "me/email", chi.bearer, { email: email.toUpperCase(), password: PASSWORD }).expect(202);
    expect(postino.a(email).map((e) => e.modello)).toEqual(["conferma-nuova-email"]);
    expect(postino.a(chi.email).map((e) => e.modello)).toEqual(["avviso-cambio-email"]);
    await accedi(chi.email).expect(200);
    await accedi(email).expect(401);

    await request(http).post("/api/v1/auth/password/recupero").send({ email: chi.email }).expect(202);
    const vecchioLink = postino.token(chi.email);
    const token = postino.token(email);
    await conferma(token).expect(204);
    await conferma(token).expect(400); // si usa una volta sola
    await accedi(email).expect(200);
    await accedi(chi.email).expect(401);
    await request(http).post("/api/v1/auth/password/reimpostazione").send({ token: vecchioLink, password: "un-altra-frase-lunga" }).expect(400);
    expect((await prisma.sostenitore.findUniqueOrThrow({ where: { utente_id: chi.id } })).email).toBe(email);
    expect((await chiama("get", "me", chi.bearer).expect(200)).body.email).toBe(email); // resta dentro
    expect(await prisma.registroModifiche.count({ where: { record_id: chi.id, campo: "email", valore_nuovo: email } })).toBe(1);
  });

  it("cambio verso un'email già registrata: stessa risposta, e lo sa solo il titolare", async () => {
    const [chi, altro] = [await persona("Dina"), await persona("Elio")];
    const libera = nuovo("dina.nuova");
    const a = await chiama("post", "me/email", chi.bearer, { email: libera, password: PASSWORD }).expect(202);
    const b = await chiama("post", "me/email", chi.bearer, { email: altro.email, password: PASSWORD }).expect(202);
    expect(b.body).toEqual(a.body);
    expect(postino.a(altro.email).map((e) => e.modello)).toEqual(["registrazione-gia-presente"]);
    // Registrata da un'altra persona prima della conferma.
    await prisma.utente.create({ data: { nome: "Fa", cognome: "Presto", email: libera, hash_password: "x" } });
    await conferma(postino.token(libera)).expect(409);
    await accedi(chi.email).expect(200);
  });

  it("nome e cognome cambiano anche per la certificazione", async () => {
    const chi = await persona("Gina", { dona: true });
    await chiama("patch", "me", chi.bearer, { nome: " Luigina " }).expect(200);
    expect(await prisma.sostenitore.findUniqueOrThrow({ where: { utente_id: chi.id } })).toMatchObject({ nome: "Luigina", cognome: "Rossi" });
  });

  it("con la verifica in due passaggi il codice serve dal successivo accesso (AC-04)", async () => {
    const chi = await persona("Ida");
    const { segreto } = (await chiama("post", "me/due-passaggi", chi.bearer).expect(200)).body;
    expect((await accedi(chi.email).expect(200)).body.passaggio).toBe("completato"); // non ancora confermata
    await chiama("post", "me/due-passaggi/conferma", chi.bearer, { codice: codiceTotp(segreto, new Date()) }).expect(204);
    expect((await accedi(chi.email).expect(200)).body.passaggio).toBe("codice");
  });

  it("la richiesta di cancellazione arriva all'amministratore una volta sola, con l'avviso sui dati fiscali (AC-05)", async () => {
    const [chi, capo] = [await persona("Lea", { dona: true }), await persona("Capo", { ruolo: "amministratore" })];
    await Promise.all([1, 2].map(() => chiama("post", "me/richiesta-cancellazione", chi.bearer).expect(204)));
    const sue = await prisma.segnalazione.findMany({ where: { record_id: chi.id } });
    expect(sue).toMatchObject([{ tipo: "richiesta_cancellazione", stato: "aperta" }]);
    const email = postino.a(chi.email);
    expect(email.map((e) => e.modello)).toEqual(["cancellazione-richiesta"]);
    expect(email[0]!.testo).toContain("10 anni");
    const { items } = (await chiama("get", "segnalazioni?pageSize=100", capo.bearer).expect(200)).body;
    expect(items).toContainEqual(expect.objectContaining({ tipo: "richiesta_cancellazione", email: chi.email }));
    await accedi(chi.email).expect(200); // finché non decide l'amministratore l'account resta
  });
});
