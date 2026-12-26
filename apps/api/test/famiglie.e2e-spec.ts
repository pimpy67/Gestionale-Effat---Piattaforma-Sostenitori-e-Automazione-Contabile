import { randomBytes } from "node:crypto";
import type { Server } from "node:http";
import { mkdtemp, rm } from "node:fs/promises";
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

// Richiede un PostgreSQL raggiungibile con DATABASE_URL e le migrazioni applicate.
// Le scansioni finiscono in una cartella temporanea, mai in quella di sviluppo.

class PostinoFinto extends InvioEmail {
  async invia(_email: EmailDaInviare): Promise<void> {}
}

const PASSWORD = "una-frase-lunga-e-sicura";
const corsa = randomBytes(4).toString("hex");
const indirizzo = (nome: string) => `${nome}.${corsa}@esempio.invalid`;
const PDF_VALIDO = Buffer.from("%PDF-1.4\n% scansione di prova\n%%EOF\n");

describe("famiglie: scansione del modulo di consenso (FR-CON-01, FR-RUO-02)", () => {
  let app: INestApplication;
  let http: Server;
  let prisma: PrismaService;
  let cartellaFile: string;
  const segreti = new Map<string, string>();

  beforeAll(async () => {
    cartellaFile = await mkdtemp(path.join(os.tmpdir(), "effata-e2e-scansioni-"));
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
  });

  afterAll(async () => {
    await app.close();
    await rm(cartellaFile, { recursive: true, force: true });
  });

  async function creaUtente(nome: string, ruolo: "amministratore" | "volontario"): Promise<string> {
    const email = indirizzo(nome);
    await prisma.utente.create({
      data: {
        nome: "Anna",
        cognome: nome,
        email,
        email_confermata_il: new Date(),
        hash_password: await new CifraturaArgon2().calcola(PASSWORD),
        ruoli: { create: [{ ruolo }] },
      },
    });
    return email;
  }

  // Accesso completo: al primo accesso attiva la verifica in due passaggi, poi chiede il codice.
  async function accedi(email: string): Promise<string> {
    const primo = await request(http).post("/api/v1/auth/accesso").send({ email, password: PASSWORD }).expect(200);
    if (primo.body.passaggio === "attivazione") {
      const { body } = await request(http).post("/api/v1/auth/due-passaggi/attivazione").send({ tokenVerifica: primo.body.tokenVerifica }).expect(200);
      const fine = await request(http)
        .post("/api/v1/auth/due-passaggi/conferma")
        .send({ tokenVerifica: primo.body.tokenVerifica, codice: codiceTotp(body.segreto, new Date()) })
        .expect(200);
      segreti.set(email, body.segreto);
      return fine.body.tokenAccesso;
    }
    const fine = await request(http)
      .post("/api/v1/auth/due-passaggi/verifica")
      .send({ tokenVerifica: primo.body.tokenVerifica, codice: codiceTotp(segreti.get(email)!, new Date()) })
      .expect(200);
    return fine.body.tokenAccesso;
  }

  async function nuovaFamiglia(bearer: string): Promise<string> {
    const { body } = await request(http)
      .post("/api/v1/famiglie")
      .set("Authorization", bearer)
      .send({ genitoreTutore: "Mariam Akello", villaggio: "Lira", distretto: "Lira" })
      .expect(201);
    return body.id;
  }

  function campiModulo(richiesta: request.Test, caselle: Record<string, string>) {
    return richiesta
      .field("firmatoIl", "2026-12-20")
      .field("raccoltoDa", "Silvia")
      .field("padrino", caselle.padrino ?? "false")
      .field("pubblicazione", caselle.pubblicazione ?? "false")
      .field("compleanno", caselle.compleanno ?? "false")
      .field("salute", caselle.salute ?? "false");
  }

  it("accetta un PDF, registra le caselle e l'amministratore rilegge la scansione", async () => {
    const emailAmministratore = await creaUtente("admin-scansione", "amministratore");
    const bearer = `Bearer ${await accedi(emailAmministratore)}`;
    const famigliaId = await nuovaFamiglia(bearer);

    const caricato = await campiModulo(
      request(http).post(`/api/v1/famiglie/${famigliaId}/moduli-consenso`).set("Authorization", bearer),
      { padrino: "true", pubblicazione: "false" },
    )
      .attach("scansione", PDF_VALIDO, { filename: "modulo.pdf", contentType: "application/pdf" })
      .expect(201);
    expect(caricato.body.consensi).toMatchObject({ padrino: true, pubblicazione: false });
    expect(caricato.body.ultimoModulo).toMatchObject({ raccoltoDa: "Silvia", firmatoIl: "2026-12-20" });

    const moduloId = (await prisma.moduloConsenso.findFirst({ where: { famiglia_id: famigliaId } }))!.id;
    const letta = await request(http).get(`/api/v1/famiglie/moduli-consenso/${moduloId}/scansione`).set("Authorization", bearer).expect(200);
    expect(letta.headers["content-type"]).toContain("application/pdf");
    expect(Buffer.from(letta.body).equals(PDF_VALIDO)).toBe(true);

    // La lettura resta nel registro: chi, quale modulo, quale azione (NFR-08).
    const amministratore = await prisma.utente.findUniqueOrThrow({ where: { email: emailAmministratore } });
    const traccia = await prisma.registroModifiche.findMany({ where: { record_id: moduloId, campo: "accesso" } });
    expect(traccia).toHaveLength(1);
    expect(traccia[0]).toMatchObject({ utente_id: amministratore.id, tabella: "modulo_consenso", valore_nuovo: "scansione letta" });
  });

  it("rifiuta un file che non è un PDF, JPG o PNG, anche con il nome .pdf", async () => {
    const bearer = `Bearer ${await accedi(await creaUtente("admin-falso", "amministratore"))}`;
    const famigliaId = await nuovaFamiglia(bearer);
    await campiModulo(request(http).post(`/api/v1/famiglie/${famigliaId}/moduli-consenso`).set("Authorization", bearer), {})
      .attach("scansione", Buffer.from("<html>non è un modulo</html>"), { filename: "modulo.pdf", contentType: "application/pdf" })
      .expect(400);
    expect(await prisma.moduloConsenso.count({ where: { famiglia_id: famigliaId } })).toBe(0);
  });

  it("chiede la scansione e rifiuta un file oltre 10 MB", async () => {
    const bearer = `Bearer ${await accedi(await creaUtente("admin-grande", "amministratore"))}`;
    const famigliaId = await nuovaFamiglia(bearer);
    const troppoGrande = Buffer.concat([PDF_VALIDO, Buffer.alloc(10 * 1024 * 1024)]);
    await campiModulo(request(http).post(`/api/v1/famiglie/${famigliaId}/moduli-consenso`).set("Authorization", bearer), {})
      .attach("scansione", troppoGrande, { filename: "grande.pdf", contentType: "application/pdf" })
      .expect(413);
  });

  it("chiede la scansione se manca il file", async () => {
    const bearer = `Bearer ${await accedi(await creaUtente("admin-senza-file", "amministratore"))}`;
    const famigliaId = await nuovaFamiglia(bearer);
    await campiModulo(request(http).post(`/api/v1/famiglie/${famigliaId}/moduli-consenso`).set("Authorization", bearer), {}).expect(400);
  });

  it("il volontario non vede né carica le scansioni (403)", async () => {
    const amministratore = `Bearer ${await accedi(await creaUtente("admin-per-volontario", "amministratore"))}`;
    const famigliaId = await nuovaFamiglia(amministratore);
    await campiModulo(request(http).post(`/api/v1/famiglie/${famigliaId}/moduli-consenso`).set("Authorization", amministratore), {})
      .attach("scansione", PDF_VALIDO, { filename: "modulo.pdf", contentType: "application/pdf" })
      .expect(201);
    const moduloId = (await prisma.moduloConsenso.findFirst({ where: { famiglia_id: famigliaId } }))!.id;

    const volontario = `Bearer ${await accedi(await creaUtente("volontario-scansioni", "volontario"))}`;
    await request(http).get(`/api/v1/famiglie/moduli-consenso/${moduloId}/scansione`).set("Authorization", volontario).expect(403);
    expect(await prisma.registroModifiche.count({ where: { record_id: moduloId, campo: "accesso" } })).toBe(0);
    await request(http).post(`/api/v1/famiglie/${famigliaId}/moduli-consenso`).set("Authorization", volontario).expect(403);
    await request(http).get(`/api/v1/famiglie/${famigliaId}`).set("Authorization", volontario).expect(403);
    expect(await prisma.registroModifiche.count({ where: { record_id: famigliaId, campo: "accesso" } })).toBe(0);
  });

  it("risposte in camelCase: codice FAM alla creazione, BAM alla conferma del bambino", async () => {
    const bearer = `Bearer ${await accedi(await creaUtente("admin-risposte", "amministratore"))}`;
    const { body: famiglia } = await request(http)
      .post("/api/v1/famiglie")
      .set("Authorization", bearer)
      .send({ genitoreTutore: "Mariam Akello", villaggio: "Lira", distretto: "Lira" })
      .expect(201);
    expect(famiglia).toMatchObject({
      genitoreTutore: "Mariam Akello",
      codice: expect.stringMatching(/^FAM-\d{4}$/),
      consensi: { padrino: false, pubblicazione: false, compleanno: false, salute: false },
    });

    const { body: bambino } = await request(http)
      .post(`/api/v1/famiglie/${famiglia.id}/bambini`)
      .set("Authorization", bearer)
      .send({ nome: `Akello ${corsa}`, dataNascita: "2016-03-14", villaggio: "Lira" }) // nome unico: niente avviso di doppione se si ripete la prova
      .expect(201);
    expect(bambino).toMatchObject({ nome: `Akello ${corsa}`, dataNascita: "2016-03-14", codice: null });

    const { body: confermato } = await request(http).post(`/api/v1/famiglie/bambini/${bambino.id}/conferma`).set("Authorization", bearer).expect(201);
    expect(confermato.codice).toMatch(/^BAM-\d{4}$/);

    const { body: scheda } = await request(http).get(`/api/v1/famiglie/${famiglia.id}`).set("Authorization", bearer).expect(200);
    expect(scheda.bambini).toHaveLength(1);

    // La lettura della scheda resta nel registro: chi, quale famiglia (NFR-08).
    const letture = await prisma.registroModifiche.findMany({ where: { record_id: famiglia.id, campo: "accesso" } });
    expect(letture).toHaveLength(1);
    expect(letture[0]).toMatchObject({ tabella: "famiglia", valore_nuovo: "scheda letta" });
  });

  it("corregge famiglia e bambino, registra solo i campi cambiati e non tocca i codici", async () => {
    const bearer = `Bearer ${await accedi(await creaUtente("admin-modifica", "amministratore"))}`;
    const volontario = `Bearer ${await accedi(await creaUtente("volontario-modifica", "volontario"))}`;
    const id = await nuovaFamiglia(bearer);
    const { body: prima } = await request(http).get(`/api/v1/famiglie/${id}`).set("Authorization", bearer).expect(200);

    const { body: famiglia } = await request(http)
      .patch(`/api/v1/famiglie/${id}`)
      .set("Authorization", bearer)
      .send({ genitoreTutore: "Mary Akello", villaggio: "Lira" })
      .expect(200);
    expect(famiglia).toMatchObject({ genitoreTutore: "Mary Akello", distretto: "Lira", codice: prima.codice });
    const cambi = async (record_id: string) =>
      (await prisma.registroModifiche.findMany({ where: { record_id, campo: { notIn: ["creazione", "accesso"] } } })).map((r) => [r.campo, r.valore_precedente, r.valore_nuovo]).sort();
    expect(await cambi(id)).toEqual([["genitore_tutore", "Mariam Akello", "Mary Akello"]]);

    const { body: bambino } = await request(http)
      .post(`/api/v1/famiglie/${id}/bambini`)
      .set("Authorization", bearer)
      .send({ nome: "Grase", dataNascita: "2016-03-12", villaggio: "Lira", classe: "P4" })
      .expect(201);
    const rotta = `/api/v1/famiglie/bambini/${bambino.id}`;
    const { body: corretto } = await request(http)
      .patch(rotta)
      .set("Authorization", bearer)
      .send({ nome: "Grace", dataNascita: "2016-03-14", villaggio: "Lira", classe: null })
      .expect(200);
    expect(corretto).toMatchObject({ nome: "Grace", dataNascita: "2016-03-14", classe: null, codice: null });
    const attesi = [["classe", "P4", null], ["data_nascita", "2016-03-12", "2016-03-14"], ["nome", "Grase", "Grace"]];
    expect(await cambi(bambino.id)).toEqual(attesi);

    // Dati non validi, codice e volontario: rifiutati, e nulla cambia.
    for (const corpo of [{ nome: " " }, { nome: null }, { villaggio: null }, { dataNascita: "ieri" }, { nome: "Altro", codice: "BAM-9999" }]) {
      await request(http).patch(rotta).set("Authorization", bearer).send(corpo).expect(400);
    }
    await request(http).patch(`/api/v1/famiglie/${id}`).set("Authorization", bearer).send({ distretto: "" }).expect(400);
    await request(http).patch(rotta).set("Authorization", volontario).send({ nome: "Altro" }).expect(403);
    await request(http).patch(`/api/v1/famiglie/${id}`).set("Authorization", volontario).send({ villaggio: "Altro" }).expect(403);
    await request(http).patch("/api/v1/famiglie/bambini/00000000-0000-4000-8000-000000000000").set("Authorization", bearer).send({ nome: "Altro" }).expect(404);
    expect(await cambi(bambino.id)).toEqual(attesi);
  });

  it("avvisa del possibile doppione, anche in un'altra famiglia, e aggiunge solo con la conferma", async () => {
    const bearer = `Bearer ${await accedi(await creaUtente("admin-doppioni", "amministratore"))}`;
    const [prima, seconda] = [await nuovaFamiglia(bearer), await nuovaFamiglia(bearer)];
    const nome = `Grace ${corsa}`;
    const aggiungi = (id: string, dati: object) =>
      request(http).post(`/api/v1/famiglie/${id}/bambini`).set("Authorization", bearer).send({ nome, dataNascita: "2015-05-20", villaggio: "Lira", ...dati });
    const quanti = () => prisma.bambino.count({ where: { famiglia_id: { in: [prima, seconda] } } });

    await aggiungi(prima, {}).expect(201);
    const { body: avviso } = await aggiungi(seconda, { nome: ` ${nome.toUpperCase()}` }).expect(409);
    expect(avviso.detail).toContain(`${nome} (da confermare), famiglia FAM-`);
    expect(await quanti()).toBe(1);

    await aggiungi(seconda, { dataNascita: "2015-05-21" }).expect(201); // altra data: nessun avviso
    await aggiungi(seconda, { confermaDoppione: true }).expect(201);
    expect(await quanti()).toBe(3);
  });

  it("il bambino esce dal programma con data e motivo, una volta sola, e resta in archivio", async () => {
    const bearer = `Bearer ${await accedi(await creaUtente("admin-uscita", "amministratore"))}`;
    const volontario = `Bearer ${await accedi(await creaUtente("volontario-uscita", "volontario"))}`;
    const id = await nuovaFamiglia(bearer);
    const { body: bambino } = await request(http)
      .post(`/api/v1/famiglie/${id}/bambini`)
      .set("Authorization", bearer)
      .send({ nome: `Joseph ${corsa}`, dataNascita: "2014-02-10", villaggio: "Lira" })
      .expect(201);
    const esci = (dati: object, chi = bearer) => request(http).post(`/api/v1/famiglie/bambini/${bambino.id}/uscita`).set("Authorization", chi).send(dati);
    const valida = { data: "2026-12-20", motivo: " La famiglia si è trasferita " };

    for (const sbagliata of [{ data: "2026-12-20" }, { ...valida, motivo: " " }, { ...valida, data: "2026-02-31" }, { ...valida, data: "2014-02-09" }, { ...valida, data: "2999-01-01" }]) {
      await esci(sbagliata).expect(400);
    }
    await esci(valida, volontario).expect(403);
    await request(http).post("/api/v1/famiglie/bambini/00000000-0000-4000-8000-000000000000/uscita").set("Authorization", bearer).send(valida).expect(404);

    const { body: uscito } = await esci(valida).expect(200);
    expect(uscito).toMatchObject({ stato: "uscito", uscitoIl: "2026-12-20", motivoUscita: "La famiglia si è trasferita" });
    await esci({ ...valida, motivo: "Altro" }).expect(409);

    const { body: scheda } = await request(http).get(`/api/v1/famiglie/${id}`).set("Authorization", bearer).expect(200);
    expect(scheda.bambini).toEqual([uscito]);
    const righe = await prisma.registroModifiche.findMany({ where: { record_id: bambino.id, campo: { not: "creazione" } } });
    expect(righe.map((r) => [r.campo, r.valore_precedente, r.valore_nuovo]).sort()).toEqual([
      ["motivo_uscita", null, "La famiglia si è trasferita"],
      ["stato", "attivo", "uscito"],
      ["uscito_il", null, "2026-12-20"],
    ]);
  });

  it("dati sanitari: solo l'amministratore, solo con il consenso, letture registrate senza il testo", async () => {
    const bearer = `Bearer ${await accedi(await creaUtente("admin-sanitari", "amministratore"))}`;
    const volontario = `Bearer ${await accedi(await creaUtente("volontario-sanitari", "volontario"))}`;
    const id = await nuovaFamiglia(bearer);
    const nuovoBambino = async (nome: string) => {
      const { body } = await request(http)
        .post(`/api/v1/famiglie/${id}/bambini`)
        .set("Authorization", bearer)
        .send({ nome: `${nome} ${corsa}`, dataNascita: "2015-08-01", villaggio: "Lira" })
        .expect(201);
      const { body: confermato } = await request(http).post(`/api/v1/famiglie/bambini/${body.id}/conferma`).set("Authorization", bearer).expect(201);
      return confermato as { id: string; codice: string };
    };
    const [bambino, altro] = [await nuovoBambino("Sarah"), await nuovoBambino("Peter")];
    const rotta = `/api/v1/bambini/${bambino.codice}/dati-sanitari`;
    const testo = "Operazione al piede prevista a marzo.";
    const leggi = async () => (await request(http).get(rotta).set("Authorization", bearer).expect(200)).body;
    const scrivi = (corpo: object, chi = bearer) => request(http).post(rotta).set("Authorization", chi).send(corpo);

    // Senza modulo la casella vale no.
    await scrivi({ testo }).expect(422);
    expect(await leggi()).toEqual({ consenso: false, note: [] });

    await campiModulo(request(http).post(`/api/v1/famiglie/${id}/moduli-consenso`).set("Authorization", bearer), { salute: "true" })
      .attach("scansione", PDF_VALIDO, "modulo.pdf")
      .expect(201);
    await scrivi({ testo: " " }).expect(400);
    const { body: nota } = await scrivi({ testo: ` ${testo} ` }).expect(201);
    const risposta = await request(http).get(rotta).set("Authorization", bearer).expect(200);
    expect(risposta.headers["cache-control"]).toBe("no-store");
    expect(risposta.body).toEqual({ consenso: true, note: [{ id: nota.id, testo, creatoIl: nota.creatoIl }] });

    // Il volontario non legge, non scrive e non cancella; la scheda normale non contiene le note.
    await request(http).get(rotta).set("Authorization", volontario).expect(403);
    await scrivi({ testo }, volontario).expect(403);
    await request(http).delete(`${rotta}/${nota.id}`).set("Authorization", volontario).expect(403);
    await request(http).get(rotta).expect(401);
    const { text: scheda } = await request(http).get(`/api/v1/famiglie/${id}`).set("Authorization", bearer).expect(200);
    expect(scheda).not.toContain(testo);

    // Dopo la revoca il testo non esce più, non si scrive, ma si può cancellare.
    await request(http).post(`/api/v1/famiglie/${id}/revoche`).set("Authorization", bearer).send({ scopo: "salute" }).expect(201);
    expect(await leggi()).toEqual({ consenso: false, note: [{ id: nota.id, testo: null, creatoIl: nota.creatoIl }] });
    await scrivi({ testo }).expect(422);
    await request(http).delete(`/api/v1/bambini/${altro.codice}/dati-sanitari/${nota.id}`).set("Authorization", bearer).expect(404); // la nota è di un altro bambino
    await request(http).delete(`${rotta}/${nota.id}`).set("Authorization", bearer).expect(204);
    expect(await prisma.datoSanitario.count({ where: { bambino_id: bambino.id } })).toBe(0);
    await request(http).get("/api/v1/bambini/BAM-999999/dati-sanitari").set("Authorization", bearer).expect(404);

    const righe = await prisma.registroModifiche.findMany({ where: { tabella: "dato_sanitario", record_id: bambino.id }, orderBy: { creato_il: "asc" } });
    expect(righe.map((r) => r.campo)).toEqual(["creazione", "accesso", "eliminazione"]);
    expect(JSON.stringify(righe)).not.toContain("Operazione");
  });
});
