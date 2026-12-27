import { randomBytes } from "node:crypto";
import type { Server } from "node:http";
import { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { AppModule } from "../src/app.module";
import { configuraApp } from "../src/comune/configura-app";
import { PrismaService } from "../src/comune/database/prisma.service";
import { ElencoPasswordViolate } from "../src/moduli/accessi/applicazione/porte";
import { EmailDaInviare, InvioEmail } from "../src/moduli/notifiche/applicazione/invio-email";

// Richiede un PostgreSQL raggiungibile con DATABASE_URL e le migrazioni applicate. Dati fittizi.

class PostinoFinto extends InvioEmail {
  private ultimo = "";
  async invia(email: EmailDaInviare): Promise<void> {
    this.ultimo = email.testo;
  }
  token(): string {
    return decodeURIComponent(this.ultimo.match(/[?&]token=([^\s&]+)/)![1]!);
  }
}

const PASSWORD = "una-frase-lunga-e-sicura";
const corsa = randomBytes(4).toString("hex");

describe("carrello e preferiti (SOS-03, FR-SOS-02)", () => {
  let app: INestApplication;
  let http: Server;
  let prisma: PrismaService;
  const postino = new PostinoFinto();
  const id: Record<string, string> = {};
  let numero = parseInt(corsa, 16);

  beforeAll(async () => {
    process.env.LIMITE_TENTATIVI_IP = "1000";
    process.env.LIMITE_TENTATIVI_EMAIL = "1000";
    const modulo = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(InvioEmail)
      .useValue(postino)
      .overrideProvider(ElencoPasswordViolate)
      .useValue({ contiene: async () => false })
      .compile();
    app = modulo.createNestApplication();
    configuraApp(app);
    await app.init();
    http = app.getHttpServer();
    prisma = app.get(PrismaService);

    const capitolo = await prisma.capitolo.create({ data: { nome: `Carrello ${corsa}` } });
    const categoria = async (nome: string, tipo: "richiesta_personale" | "voce_fissa", listino: number | null, inVetrina = true) =>
      (await prisma.categoria.create({ data: { nome: `${nome} ${corsa}`, tipo, capitolo_id: capitolo.id, costo_listino_centesimi: listino, in_vetrina: inVetrina } })).id;
    id.scuola = await categoria("Scuola", "richiesta_personale", 18000);
    id.galline = await categoria("Galline", "voce_fissa", 1000);
    id.opere = await categoria("Opere", "voce_fissa", null);
    id.nascosta = await categoria("Nascosta", "voce_fissa", 1000, false);
    const famiglia = await prisma.famiglia.create({ data: { genitore_tutore: `Mary ${corsa}`, villaggio: "Lira", distretto: "Lira" } });
    id.famiglia = famiglia.id;
  });

  afterAll(async () => {
    await app.close();
  });

  async function richiesta(stato: "bozza" | "aperta" | "sostenuta" = "aperta"): Promise<string> {
    const codice = `RIC-${++numero}`;
    await prisma.richiesta.create({
      data: { codice, categoria_id: id.scuola!, famiglia_id: id.famiglia!, titolo: "Un tetto", storia: "Prova", costo_centesimi: 18000, stato, sostenuta_il: stato === "sostenuta" ? new Date() : null },
    });
    return codice;
  }
  async function entraOspite(nome: string): Promise<{ email: string; bearer: string }> {
    const email = `${nome}.${corsa}@esempio.invalid`;
    await request(http).post("/api/v1/auth/ospite").send({ email, presaVisioneInformativa: true }).expect(202);
    const { body } = await request(http).post("/api/v1/auth/ospite/accesso").send({ token: postino.token() }).expect(200);
    return { email, bearer: `Bearer ${body.tokenAccesso}` };
  }
  const chiama = (metodo: "get" | "post" | "delete", rotta: string, bearer: string) => request(http)[metodo](`/api/v1/me/${rotta}`).set("Authorization", bearer);
  const metti = (bearer: string, voce: string, importoCentesimi?: number) => chiama("post", "carrello", bearer).send({ voce, importoCentesimi });
  const voci = async (bearer: string, dove: "carrello" | "preferiti") => {
    const { body } = await chiama("get", dove, bearer).expect(200);
    return (dove === "carrello" ? body.voci : body).map((v: { voce: string }) => v.voce);
  };

  it("l'ospite riempie il carrello, si registra e lo ritrova; all'uscita passa nei preferiti (SOS-01 AC-08, SOS-03 AC-06)", async () => {
    const ospite = await entraOspite("laura");
    const codice = await richiesta();
    await metti(ospite.bearer, codice).expect(204);
    await metti(ospite.bearer, id.galline!, 2000).expect(204);
    const salvata = await richiesta();
    await chiama("post", "preferiti", ospite.bearer).send({ voce: salvata }).expect(204);

    await request(http).post("/api/v1/auth/registrazione").set("Authorization", ospite.bearer).send({ nome: "Laura", cognome: "Prova", email: ospite.email, password: PASSWORD }).expect(202);
    const conferma = await request(http).post("/api/v1/auth/conferma-email").send({ token: postino.token() }).expect(200);
    const utente = `Bearer ${conferma.body.tokenAccesso}`;
    const { body } = await chiama("get", "carrello", utente).expect(200);
    expect(body.totaleCentesimi).toBe(20000);
    expect(body.voci.map((v: { voce: string }) => v.voce)).toEqual([codice, id.galline]);

    // Entra anche dal PC: uscendo da lì il carrello passa nei preferiti, e una seconda uscita non sposta altro.
    const pc = await request(http).post("/api/v1/auth/accesso").send({ email: ospite.email, password: PASSWORD }).expect(200);
    const cookie = String(pc.headers["set-cookie"]).split(";")[0]!;
    await chiama("post", "preferiti", utente).send({ voce: codice }).expect(204); // già nei preferiti: niente doppione
    const esci = () => request(http).post("/api/v1/auth/uscita").set("Cookie", cookie).expect(204);
    await esci();
    expect(await voci(utente, "carrello")).toEqual([]);
    expect((await voci(utente, "preferiti")).sort()).toEqual([codice, id.galline, salvata].sort());
    await metti(utente, codice).expect(204);
    await esci();
    expect(await voci(utente, "carrello")).toEqual([codice]);

    // Senza uscire: se è ancora dentro da un altro dispositivo il carrello resta, a sessione scaduta passa nei preferiti (AC-06).
    const rientra = () => request(http).post("/api/v1/auth/accesso").send({ email: ospite.email, password: PASSWORD }).expect(200);
    await rientra();
    expect(await voci(utente, "carrello")).toEqual([codice]);
    const { id: utente_id } = await prisma.utente.findUniqueOrThrow({ where: { email: ospite.email } });
    await prisma.sessione.updateMany({ where: { utente_id }, data: { scade_il: new Date(Date.now() - 1000) } });
    await rientra();
    expect(await voci(utente, "carrello")).toEqual([]);
    expect(await voci(utente, "preferiti")).toContain(codice);
  });

  it("la stessa voce sta una volta sola, anche con più clic insieme, e l'importo si aggiorna", async () => {
    const { bearer } = await entraOspite("clic");
    const codice = await richiesta();
    for (const esito of await Promise.all([1, 2, 3, 4].map(() => metti(bearer, codice)))) expect(esito.status).toBe(204);
    await metti(bearer, id.galline!, 1000).expect(204);
    await metti(bearer, id.galline!, 3000).expect(204);
    const { body } = await chiama("get", "carrello", bearer).expect(200);
    expect(body.voci).toHaveLength(2);
    expect(body.totaleCentesimi).toBe(21000);
  });

  it("dal preferito al carrello, e poi via (AC-01)", async () => {
    const { bearer } = await entraOspite("preferiti");
    const codice = await richiesta();
    for (const voce of [codice, codice, id.opere]) await chiama("post", "preferiti", bearer).send({ voce }).expect(204);
    expect((await voci(bearer, "preferiti")).sort()).toEqual([codice, id.opere].sort());
    await metti(bearer, codice).expect(204);
    expect(await voci(bearer, "preferiti")).toEqual([id.opere]);
    await chiama("delete", `preferiti/${id.opere}`, bearer).expect(204);
    await chiama("delete", `preferiti/${id.opere}`, bearer).expect(404);
    await chiama("delete", `carrello/${codice}`, bearer).expect(204);
    await chiama("delete", "carrello/materassi", bearer).expect(400);
  });

  it("l'importo delle voci fisse segue il listino, quello della richiesta lo mette il server (AC-08)", async () => {
    const { bearer } = await entraOspite("importi");
    await metti(bearer, id.galline!, 1500).expect(400);
    await metti(bearer, id.galline!).expect(400);
    await metti(bearer, id.opere!, 0).expect(400);
    await metti(bearer, id.opere!, 1234).expect(204);
    await metti(bearer, id.nascosta!, 1000).expect(404);
    await metti(bearer, id.scuola!, 18000).expect(404); // una categoria di richieste non è una voce fissa
    await metti(bearer, await richiesta(), 1).expect(204);
    expect((await chiama("get", "carrello", bearer).expect(200)).body.totaleCentesimi).toBe(1234 + 18000);
  });

  it("una richiesta sostenuta da altri resta nel carrello come non disponibile e fuori dal totale (AC-05)", async () => {
    const { bearer } = await entraOspite("sostenuta");
    const codice = await richiesta();
    await metti(bearer, codice).expect(204);
    await prisma.richiesta.update({ where: { codice }, data: { stato: "sostenuta", sostenuta_il: new Date() } });
    const { body } = await chiama("get", "carrello", bearer).expect(200);
    expect(body.voci[0]).toMatchObject({ voce: codice, disponibile: false, richiesta: { sostenuta: true } });
    expect(body.totaleCentesimi).toBe(0);
    await metti(bearer, codice).expect(409);
    await metti(bearer, await richiesta("bozza")).expect(404); // una bozza non si rivela
  });

  it("ognuno vede e tocca solo il suo", async () => {
    const [anna, bruno] = [await entraOspite("anna"), await entraOspite("bruno")];
    const codice = await richiesta();
    await metti(anna.bearer, codice).expect(204);
    expect(await voci(bruno.bearer, "carrello")).toEqual([]);
    await chiama("delete", `carrello/${codice}`, bruno.bearer).expect(404);
    expect(await voci(anna.bearer, "carrello")).toEqual([codice]);
    await request(http).get("/api/v1/me/carrello").expect(401);
  });
});
