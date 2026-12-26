import { randomBytes } from "node:crypto";
import type { Server } from "node:http";
import { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { AppModule } from "../src/app.module";
import { configuraApp } from "../src/comune/configura-app";
import { PrismaService } from "../src/comune/database/prisma.service";
import { codiceTotp } from "../src/moduli/accessi/applicazione/totp";
import { CifraturaArgon2 } from "../src/moduli/accessi/infrastruttura/cifratura-argon2";
import { oggiInItalia } from "../src/moduli/famiglie/dominio/uscita";
import { EmailDaInviare, InvioEmail } from "../src/moduli/notifiche/applicazione/invio-email";

// Richiede un PostgreSQL raggiungibile con DATABASE_URL e le migrazioni applicate. Dati fittizi.

class PostinoFinto extends InvioEmail {
  ultimo = "";
  async invia(email: EmailDaInviare): Promise<void> {
    this.ultimo = email.testo;
  }
}
const PASSWORD = "una-frase-lunga-e-sicura";
const corsa = randomBytes(4).toString("hex");

describe("notizie (FR-INF-01)", () => {
  let app: INestApplication;
  let http: Server;
  let prisma: PrismaService;
  let admin: string;
  let ospite: string;
  const postino = new PostinoFinto();

  beforeAll(async () => {
    const modulo = await Test.createTestingModule({ imports: [AppModule] }).overrideProvider(InvioEmail).useValue(postino).compile();
    app = modulo.createNestApplication();
    configuraApp(app);
    await app.init();
    http = app.getHttpServer();
    prisma = app.get(PrismaService);

    const email = `admin.${corsa}@esempio.invalid`;
    const hash_password = await new CifraturaArgon2().calcola(PASSWORD);
    await prisma.utente.create({ data: { nome: "Anna", cognome: "Admin", email, email_confermata_il: new Date(), hash_password, ruoli: { create: [{ ruolo: "amministratore" }] } } });
    const auth = (rotta: string, corpo: object) => request(http).post(`/api/v1/auth/${rotta}`).send(corpo);
    const { tokenVerifica } = (await auth("accesso", { email, password: PASSWORD }).expect(200)).body;
    const { segreto } = (await auth("due-passaggi/attivazione", { tokenVerifica }).expect(200)).body;
    admin = `Bearer ${(await auth("due-passaggi/conferma", { tokenVerifica, codice: codiceTotp(segreto, new Date()) }).expect(200)).body.tokenAccesso}`;

    await auth("ospite", { email: `ospite.${corsa}@esempio.invalid`, presaVisioneInformativa: true }).expect(202);
    const token = decodeURIComponent(postino.ultimo.match(/[?&]token=([^\s&]+)/)![1]!);
    ospite = `Bearer ${(await auth("ospite/accesso", { token }).expect(200)).body.tokenAccesso}`;
  });

  afterAll(async () => {
    await app.close();
  });

  const chiama = (metodo: "get" | "post" | "patch" | "delete", rotta: string, chi: string) => request(http)[metodo](`/api/v1/notizie${rotta}`).set("Authorization", chi);
  const titoli = async (rotta: string, chi: string) => (await chiama("get", rotta, chi).expect(200)).body.map((n: { titolo: string }) => n.titolo);

  it("l'amministratore pubblica e l'ospite legge fino al giorno di fine compreso", async () => {
    const oggi = oggiInItalia(new Date());
    const ieri = oggiInItalia(new Date(Date.now() - 24 * 60 * 60 * 1000));
    const pubblica = (titolo: string, altro: object = {}) => chiama("post", "", admin).send({ titolo: `${titolo} ${corsa}`, testo: "Testo di prova", ...altro }).expect(201);
    await pubblica("Finita", { fineIl: ieri });
    await pubblica("Ultimo giorno", { fineIl: oggi });
    const { body } = await pubblica(" Newsletter", { link: "https://effataitalia.it/newsletter" });
    expect(body).toMatchObject({ titolo: `Newsletter ${corsa}`, link: "https://effataitalia.it/newsletter", fineIl: null });
    expect(await titoli("", ospite)).toEqual([`Newsletter ${corsa}`, `Ultimo giorno ${corsa}`]);
    expect(await titoli("/tutte", admin)).toHaveLength(3);
  });

  it("si corregge, si svuota e si cancella, con il registro", async () => {
    const { body } = await chiama("post", "", admin).send({ titolo: "5x1000", testo: "Prova", fineIl: "2099-01-01" }).expect(201);
    const { body: dopo } = await chiama("patch", `/${body.id}`, admin).send({ titolo: "5×1000", fineIl: null }).expect(200);
    expect(dopo).toMatchObject({ titolo: "5×1000", testo: "Prova", fineIl: null });
    await chiama("delete", `/${body.id}`, admin).expect(204);
    await chiama("delete", `/${body.id}`, admin).expect(404);
    await chiama("patch", `/${body.id}`, admin).send({ titolo: "X" }).expect(404);
    const righe = await prisma.registroModifiche.findMany({ where: { record_id: body.id }, orderBy: { creato_il: "asc" } });
    expect(righe.map((r) => r.campo)).toEqual(["creata", "titolo", "fine_il", "cancellata"]);
  });

  it("rifiuta dati non validi e collegamenti non sicuri", async () => {
    const valida = { titolo: "Prova", testo: "Prova" };
    for (const sbagliata of [{ titolo: " " }, { testo: "" }, { link: "javascript:alert(1)" }, { link: "http://effataitalia.it" }, { fineIl: "2027-02-30" }]) {
      await chiama("post", "", admin).send({ ...valida, ...sbagliata }).expect(400);
    }
  });

  it("solo l'amministratore scrive; senza accesso non si legge", async () => {
    await chiama("post", "", ospite).send({ titolo: "X", testo: "X" }).expect(403);
    await chiama("get", "/tutte", ospite).expect(403);
    await request(http).get("/api/v1/notizie").expect(401);
  });
});
