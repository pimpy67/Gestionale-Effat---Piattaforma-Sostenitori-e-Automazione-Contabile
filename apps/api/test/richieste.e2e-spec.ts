import { randomBytes } from "node:crypto";
import type { Server } from "node:http";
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

// Richiede un PostgreSQL raggiungibile con DATABASE_URL e le migrazioni applicate. Dati fittizi.

class PostinoFinto extends InvioEmail {
  async invia(_email: EmailDaInviare): Promise<void> {}
}

const PASSWORD = "una-frase-lunga-e-sicura";
const corsa = randomBytes(4).toString("hex");
const indirizzo = (nome: string) => `${nome}.${corsa}@esempio.invalid`;

describe("richieste di sostegno in bozza (AMM-01, FR-CAT-01)", () => {
  let app: INestApplication;
  let http: Server;
  let prisma: PrismaService;
  const segreti = new Map<string, string>();
  const emails = new Map<string, string>();
  const bearers = new Map<string, string>();
  const id: Record<string, string> = {};

  beforeAll(async () => {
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
    await creaDati();
  });

  afterAll(async () => {
    await app.close();
  });

  async function creaUtente(nome: string, ruoli: Array<"amministratore" | "volontario" | "sostenitore" | "ospite">): Promise<void> {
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
  }

  // Accesso con verifica in due passaggi per amministratore e volontario (come nei test dei contenuti).
  async function accedi(nome: string): Promise<string> {
    const email = emails.get(nome)!;
    const primo = await request(http).post("/api/v1/auth/accesso").send({ email, password: PASSWORD }).expect(200);
    if (primo.body.tokenAccesso) return `Bearer ${primo.body.tokenAccesso}`;
    if (primo.body.passaggio === "attivazione") {
      const { body } = await request(http).post("/api/v1/auth/due-passaggi/attivazione").send({ tokenVerifica: primo.body.tokenVerifica }).expect(200);
      const fine = await request(http)
        .post("/api/v1/auth/due-passaggi/conferma")
        .send({ tokenVerifica: primo.body.tokenVerifica, codice: codiceTotp(body.segreto, new Date()) })
        .expect(200);
      segreti.set(nome, body.segreto);
      return `Bearer ${fine.body.tokenAccesso}`;
    }
    const fine = await request(http)
      .post("/api/v1/auth/due-passaggi/verifica")
      .send({ tokenVerifica: primo.body.tokenVerifica, codice: codiceTotp(segreti.get(nome)!, new Date()) })
      .expect(200);
    return `Bearer ${fine.body.tokenAccesso}`;
  }

  async function creaDati() {
    await creaUtente("admin", ["amministratore"]);
    await creaUtente("volontario-abilitato", ["volontario"]);
    await creaUtente("volontario", ["volontario"]);
    await creaUtente("ospite", ["ospite"]);
    await prisma.permessoVolontario.create({ data: { utente_id: id["volontario-abilitato"], azione: "prepara_richieste" } });
    for (const nome of ["admin", "volontario-abilitato", "volontario", "ospite"]) {
      bearers.set(nome, await accedi(nome));
    }
    const capitolo = await prisma.capitolo.create({ data: { nome: `Adozioni ${corsa}` } });
    id.capitolo = capitolo.id;
    const categoria = (nome: string, tipo: "richiesta_personale" | "voce_fissa") =>
      prisma.categoria.create({ data: { nome: `${nome} ${corsa}`, tipo, capitolo_id: capitolo.id, costo_listino_centesimi: 18000 } });
    id.scuola = (await categoria("Scuola", "richiesta_personale")).id;
    id.materassi = (await categoria("Materassi", "voce_fissa")).id;
    const famiglia = await prisma.famiglia.create({ data: { genitore_tutore: `Mary ${corsa}`, villaggio: "Lira", distretto: "Lira" } });
    id.famiglia = famiglia.id;
    const bambino = (nome: string, dati: object = {}) =>
      prisma.bambino.create({ data: { famiglia_id: famiglia.id, nome: `${nome} ${corsa}`, data_nascita: new Date("2016-03-14"), villaggio: "Lira", ...dati } });
    id.joseph = (await bambino("Joseph")).id;
    id.uscita = (await bambino("Grace", { stato: "uscito", uscito_il: new Date("2026-12-01"), motivo_uscita: "Prova" })).id;
  }

  const admin = () => bearers.get("admin")!;

  const chiama = (metodo: "get" | "post" | "patch" | "delete", rotta: string, chi = "admin") =>
    request(http)[metodo](`/api/v1/richieste${rotta}`).set("Authorization", bearers.get(chi)!);
  const valida = () => ({ bambinoId: id.joseph, categoriaId: id.scuola, titolo: " La scuola di Joseph ", storia: "", costoCentesimi: 18000 });

  it("crea una bozza senza codice, la corregge registrando i cambi e la cancella", async () => {
    const { body: bozza } = await chiama("post", "").send(valida()).expect(201);
    expect(bozza).toMatchObject({
      stato: "bozza",
      codice: null,
      titolo: "La scuola di Joseph",
      costoCentesimi: 18000,
      categoria: { id: id.scuola },
      beneficiario: { tipo: "bambino", id: id.joseph, nome: `Joseph ${corsa}` },
      famigliaId: id.famiglia,
    });
    const { body: corretta } = await chiama("patch", `/${bozza.id}`).send({ costoCentesimi: 20000, storia: "Vuole studiare.", titolo: "La scuola di Joseph" }).expect(200);
    expect(corretta).toMatchObject({ costoCentesimi: 20000, storia: "Vuole studiare." });
    expect((await chiama("get", `/${bozza.id}`).expect(200)).body).toEqual(corretta);
    const { body: elenco } = await chiama("get", "?stato=bozza&pageSize=100").expect(200);
    expect(elenco.items).toContainEqual(corretta);
    expect((await chiama("get", "?stato=chiusa&pageSize=100").expect(200)).body.items).not.toContainEqual(corretta);

    await chiama("delete", `/${bozza.id}`).expect(204);
    await chiama("get", `/${bozza.id}`).expect(404);
    const righe = await prisma.registroModifiche.findMany({ where: { tabella: "richiesta", record_id: bozza.id }, orderBy: { creato_il: "asc" } });
    expect(righe.map((r) => [r.campo, r.valore_precedente, r.valore_nuovo]).sort()).toEqual([
      ["costo_centesimi", "18000", "20000"],
      ["creazione", null, "La scuola di Joseph"],
      ["eliminazione", "La scuola di Joseph", null],
      ["storia", "", "Vuole studiare."],
    ]);
  });

  it("rifiuta dati incompleti, categorie non adatte e bambini non più nel programma", async () => {
    const prima = await prisma.richiesta.count();
    for (const sbagliato of [{ titolo: " " }, { costoCentesimi: 0 }, { costoCentesimi: 10.5 }, { categoriaId: "x" }, { famigliaId: id.famiglia }, { bambinoId: undefined }, { stato: "aperta" }]) {
      await chiama("post", "").send({ ...valida(), ...sbagliato }).expect(400);
    }
    await chiama("post", "").send({ ...valida(), categoriaId: id.materassi }).expect(422);
    const { body } = await chiama("post", "").send({ ...valida(), bambinoId: id.uscita }).expect(422);
    expect(body.detail).toMatch("non è più nel programma");
    expect(await prisma.richiesta.count()).toBe(prima);
  });

  it("cerca bambini e famiglie per nome e villaggio, senza chi è uscito", async () => {
    const cerca = async (testo: string) => (await chiama("get", `/beneficiari?testo=${encodeURIComponent(testo)}`).expect(200)).body as { tipo: string; id: string }[];
    expect((await cerca(`joseph ${corsa}`)).map((c) => c.id)).toEqual([id.joseph]);
    expect(await cerca(`${corsa} lira`)).toEqual([expect.objectContaining({ tipo: "bambino", id: id.joseph, dataNascita: "2016-03-14" }), expect.objectContaining({ tipo: "famiglia", id: id.famiglia, dataNascita: null })]);
    await chiama("get", "/beneficiari?testo=a").expect(400);
  });

  it("costo e categoria si cambiano fino al primo pagamento, i testi anche dopo; si cancella solo la bozza", async () => {
    const { body } = await chiama("post", "").send({ ...valida(), bambinoId: undefined, famigliaId: id.famiglia }).expect(201);
    expect(body.beneficiario).toMatchObject({ tipo: "famiglia", nome: `Mary ${corsa}` });
    await prisma.richiesta.update({ where: { id: body.id }, data: { stato: "aperta" } });
    const altra = await prisma.categoria.create({ data: { nome: `Casa ${corsa}`, tipo: "richiesta_personale", capitolo_id: id.capitolo! } });
    const correggi = (dati: object, stato: number) => chiama("patch", `/${body.id}`).send(dati).expect(stato);
    await correggi({ costoCentesimi: 19000, storia: "Serve una casa." }, 200);
    expect((await correggi({ storia: " " }, 409)).body.detail).toMatch("non può restare vuota");
    await chiama("delete", `/${body.id}`).expect(409);

    await prisma.richiesta.update({ where: { id: body.id }, data: { stato: "sostenuta", sostenuta_il: new Date() } });
    expect((await correggi({ costoCentesimi: 1, titolo: "Non salvato" }, 409)).body.detail).toMatch("già ricevuto un pagamento");
    await correggi({ categoriaId: altra.id }, 409);
    // Il modulo rimanda anche costo e categoria: se sono uguali va bene.
    const { body: corretta } = await correggi({ storia: "La casa è in costruzione.", costoCentesimi: 19000, categoriaId: id.scuola }, 200);
    expect(corretta).toMatchObject({ titolo: "La scuola di Joseph", costoCentesimi: 19000, storia: "La casa è in costruzione." });

    await prisma.richiesta.update({ where: { id: body.id }, data: { stato: "chiusa" } });
    await correggi({ titolo: "Altro" }, 409);
  });

  it("le foto: solo quelle pubbliche del bambino, nell'ordine scelto, finché non è chiusa e c'è il consenso", async () => {
    const { body: bozza } = await chiama("post", "").send(valida()).expect(201);
    const foto = async (dati: object = {}) =>
      (await prisma.contenuto.create({ data: { bambino_id: id.joseph, autore_id: id.admin!, tipo: "foto", visibilita: "pubblica", percorso_file: `foto/${randomBytes(4).toString("hex")}.jpg`, ...dati } })).id;
    const [a, b, c] = [await foto(), await foto(), await foto()];
    const vietate = [await foto({ visibilita: "riservata" }), await foto({ nascosto: true }), await foto({ bambino_id: id.uscita }), await foto({ tipo: "pagella" })];
    const scegli = (contenutoIds: string[], stato: number) => chiama("patch", `/${bozza.id}/foto`).send({ contenutoIds }).expect(stato);
    const leggi = async () => (await chiama("get", `/${bozza.id}/foto`).expect(200)).body;

    expect(await leggi()).toEqual({ consensoPubblicazione: false, foto: [] });
    await scegli([a], 422);
    const modulo = await prisma.moduloConsenso.create({ data: { famiglia_id: id.famiglia!, firmato_il: new Date("2026-12-01"), raccolto_da: "Prova", percorso_file: "moduli/prova.pdf", consenso_pubblicazione: true } });

    for (const vietata of vietate) await scegli([a, vietata], 422);
    await scegli([a, a], 400);
    await scegli([c, a], 200);
    await scegli([c, a], 200); // uguale a prima: niente riga nel registro
    await scegli([a, b, c], 200);
    expect(await leggi()).toEqual({ consensoPubblicazione: true, foto: [{ id: a, posizione: 1 }, { id: b, posizione: 2 }, { id: c, posizione: 3 }] });
    const righe = await prisma.registroModifiche.findMany({ where: { record_id: bozza.id, campo: "foto" }, orderBy: { creato_il: "asc" } });
    expect(righe.map((r) => [r.valore_precedente, r.valore_nuovo])).toEqual([[null, `${c}, ${a}`], [`${c}, ${a}`, `${a}, ${b}, ${c}`]]);

    // Una foto nascosta, o la revoca del consenso, valgono subito.
    await prisma.contenuto.update({ where: { id: a }, data: { nascosto: true } });
    expect((await leggi()).foto).toEqual([{ id: b, posizione: 2 }, { id: c, posizione: 3 }]);
    await prisma.moduloConsenso.update({ where: { id: modulo.id }, data: { revoca_pubblicazione_il: new Date() } });
    expect(await leggi()).toEqual({ consensoPubblicazione: false, foto: [] });
    await prisma.moduloConsenso.update({ where: { id: modulo.id }, data: { revoca_pubblicazione_il: null } });

    await prisma.richiesta.update({ where: { id: bozza.id }, data: { stato: "aperta" } });
    await scegli([b], 200);
    await prisma.richiesta.update({ where: { id: bozza.id }, data: { stato: "chiusa" } });
    await scegli([c], 409);
    await prisma.richiesta.update({ where: { id: bozza.id }, data: { stato: "bozza" } });
    await chiama("delete", `/${bozza.id}`).expect(204); // si cancella anche con le foto scelte
    expect(await prisma.contenuto.count({ where: { id: { in: [a, b, c] } } })).toBe(3);
  });

  it("approva: serve tutto quello che chiede il PRD, poi codice RIC e stato aperta, una volta sola", async () => {
    const famiglia = await prisma.famiglia.create({ data: { genitore_tutore: `Ruth ${corsa}`, villaggio: "Gulu", distretto: "Gulu" } });
    const sara = await prisma.bambino.create({ data: { famiglia_id: famiglia.id, nome: `Sara ${corsa}`, data_nascita: new Date("2017-05-01"), villaggio: "Gulu" } });
    const { body: bozza } = await chiama("post", "").send({ ...valida(), bambinoId: sara.id }).expect(201);
    const approva = (chi = "admin") => chiama("post", `/${bozza.id}/approvazione`, chi);

    const { body: rifiuto } = await approva().expect(422);
    for (const manca of ["modulo di consenso", "storia", "da confermare"]) expect(rifiuto.detail).toMatch(manca);
    expect((await chiama("get", `/${bozza.id}`).expect(200)).body).toMatchObject({ stato: "bozza", codice: null });

    // Tutte le caselle "no": la richiesta si approva lo stesso, dire no non toglie l'aiuto (FR-CON-01).
    await prisma.moduloConsenso.create({ data: { famiglia_id: famiglia.id, firmato_il: new Date("2026-12-01"), raccolto_da: "Prova", percorso_file: "moduli/prova.pdf" } });
    await chiama("patch", `/${bozza.id}`).send({ storia: "Vuole studiare." }).expect(200);
    await prisma.bambino.update({ where: { id: sara.id }, data: { codice: `BAM-9${parseInt(corsa, 16)}` } });
    await approva("volontario-abilitato").expect(403);

    await chiama("post", `/${bozza.id}/rimando`).send({ nota: "Da rivedere" }).expect(200); // l'approvazione toglie anche la nota
    const esiti = await Promise.all([approva(), approva()]);
    expect(esiti.map((e) => e.status).sort()).toEqual([200, 409]);
    const { body: aperta } = await chiama("get", `/${bozza.id}`).expect(200);
    expect(aperta).toMatchObject({ stato: "aperta", notaRimando: null, codice: expect.stringMatching(/^RIC-\d{4,}$/) });
    expect((await prisma.richiesta.findUniqueOrThrow({ where: { id: bozza.id } })).approvata_il).not.toBeNull();
    const righe = await prisma.registroModifiche.findMany({ where: { record_id: bozza.id, campo: { in: ["stato", "codice"] } } });
    expect(righe.map((r) => [r.campo, r.valore_precedente, r.valore_nuovo]).sort()).toEqual([["codice", null, aperta.codice], ["stato", "bozza", "aperta"]]);
  });

  it("quando il bambino esce dal programma si chiudono solo le richieste aperte (AMM-02 AC-04)", async () => {
    const peter = await prisma.bambino.create({ data: { famiglia_id: id.famiglia!, nome: `Peter ${corsa}`, data_nascita: new Date("2015-02-02"), villaggio: "Lira" } });
    const richiesta = async (stato: "bozza" | "aperta" | "sostenuta", bambino_id = peter.id) =>
      (await prisma.richiesta.create({ data: { categoria_id: id.scuola!, bambino_id, titolo: stato, storia: "Prova", costo_centesimi: 100, stato } })).id;
    const [bozza, aperta, sostenuta, diJoseph] = [await richiesta("bozza"), await richiesta("aperta"), await richiesta("sostenuta"), await richiesta("aperta", id.joseph)];

    await request(http).post(`/api/v1/famiglie/bambini/${peter.id}/uscita`).set("Authorization", admin()).send({ data: "2026-12-20", motivo: "Prova" }).expect((r) => expect(r.status).toBeLessThan(300));

    const stati = await Promise.all([bozza, aperta, sostenuta, diJoseph].map(async (r) => (await chiama("get", `/${r}`).expect(200)).body.stato));
    expect(stati).toEqual(["bozza", "chiusa", "sostenuta", "aperta"]);
    expect((await chiama("post", `/${bozza}/approvazione`).expect(422)).body.detail).toMatch("non è più nel programma");
    const righe = await prisma.registroModifiche.findMany({ where: { tabella: "richiesta", record_id: { in: [bozza, aperta, sostenuta, diJoseph] } } });
    expect(righe.map((r) => [r.record_id, r.campo, r.valore_precedente, r.valore_nuovo, r.utente_id])).toEqual([[aperta, "stato", "aperta", "chiusa", id.admin]]);
  });

  it("uscita e approvazione insieme non lasciano mai una richiesta aperta", async () => {
    const moduli = await prisma.moduloConsenso.count({ where: { famiglia_id: id.famiglia! } });
    if (moduli === 0) await prisma.moduloConsenso.create({ data: { famiglia_id: id.famiglia!, firmato_il: new Date("2026-12-01"), raccolto_da: "Prova", percorso_file: "moduli/prova.pdf" } });
    for (let i = 0; i < 8; i++) {
      const bambino = await prisma.bambino.create({ data: { codice: `BAM-8${i}${parseInt(corsa, 16)}`, famiglia_id: id.famiglia!, nome: `Gara${i} ${corsa}`, data_nascita: new Date("2015-02-02"), villaggio: "Lira" } });
      const { id: r } = await prisma.richiesta.create({ data: { categoria_id: id.scuola!, bambino_id: bambino.id, titolo: "Gara", storia: "Prova", costo_centesimi: 100 } });
      const [approvazione, uscita] = await Promise.all([
        chiama("post", `/${r}/approvazione`),
        request(http).post(`/api/v1/famiglie/bambini/${bambino.id}/uscita`).set("Authorization", admin()).send({ data: "2026-12-20", motivo: "Prova" }),
      ]);
      expect([200, 409, 422]).toContain(approvazione.status);
      expect(uscita.status).toBeLessThan(300);
      expect((await prisma.richiesta.findUniqueOrThrow({ where: { id: r } })).stato).toBe(approvazione.status === 200 ? "chiusa" : "bozza");
    }
  });

  it("il volontario abilitato prepara, corregge e cancella le sue bozze, ma non approva e non tocca quelle degli altri e le approvate", async () => {
    const v = "volontario-abilitato";
    const { body: bozza } = await chiama("post", "", v).send(valida()).expect(201);
    await chiama("patch", `/${bozza.id}`, v).send({ storia: "Vuole studiare." }).expect(200);
    await chiama("patch", `/${bozza.id}/foto`, v).send({ contenutoIds: [] }).expect(200);
    await chiama("post", `/${bozza.id}/approvazione`, v).expect(403);
    expect(bozza.cancellabile).toBe(true);
    const { body: altrui } = await chiama("post", "", "admin").send(valida()).expect(201);
    expect((await chiama("get", `/${altrui.id}`, v).expect(200)).body.cancellabile).toBe(false);
    await chiama("delete", `/${altrui.id}`, v).expect(403);
    const { body: sbagliata } = await chiama("post", "", v).send(valida()).expect(201);
    await chiama("delete", `/${sbagliata.id}`, v).expect(204);
    await chiama("get", `/${sbagliata.id}`, v).expect(404);
    expect((await prisma.registroModifiche.findFirstOrThrow({ where: { record_id: bozza.id, campo: "creazione" } })).utente_id).toBe(id[v]);

    await prisma.richiesta.update({ where: { id: bozza.id }, data: { stato: "aperta" } });
    expect((await chiama("get", `/${bozza.id}`, v).expect(200)).body.cancellabile).toBe(false);
    await chiama("delete", `/${bozza.id}`, v).expect(403);
    await chiama("patch", `/${bozza.id}`, v).send({ storia: "Altro" }).expect(403);
    await chiama("patch", `/${bozza.id}/foto`, v).send({ contenutoIds: [] }).expect(403);

    // Revocato il permesso, si ferma subito.
    await prisma.permessoVolontario.deleteMany({ where: { utente_id: id[v] } });
    await chiama("get", "", v).expect(403);
    await prisma.permessoVolontario.create({ data: { utente_id: id[v]!, azione: "prepara_richieste" } });
  });

  it("il volontario non vede cognome, data di nascita e genitore, e non li scopre cercando (Allegato B)", async () => {
    const v = "volontario-abilitato";
    const cognome = `Okello${corsa}`;
    const bambino = await prisma.bambino.create({ data: { famiglia_id: id.famiglia!, nome: `Anna ${corsa}`, cognome, data_nascita: new Date("2016-03-14"), villaggio: "Lira" } });
    const cerca = async (testo: string, chi: string) => (await chiama("get", `/beneficiari?testo=${encodeURIComponent(testo)}`, chi).expect(200)).body;

    expect(await cerca(`anna ${corsa}`, v)).toEqual([{ tipo: "bambino", id: bambino.id, codice: null, nome: `Anna ${corsa}`, villaggio: "Lira", dataNascita: null, eta: expect.any(Number) }]);
    expect(await cerca(cognome, v)).toEqual([]);
    expect(await cerca(`Mary ${corsa}`, v)).toEqual([]);
    expect(await cerca(cognome, "admin")).toEqual([expect.objectContaining({ nome: `Anna ${corsa} ${cognome}`, dataNascita: "2016-03-14" })]);

    const delBambino = await chiama("post", "", v).send({ ...valida(), bambinoId: bambino.id }).expect(201);
    const dellaFamiglia = await chiama("post", "", v).send({ ...valida(), bambinoId: undefined, famigliaId: id.famiglia }).expect(201);
    const elenco = await chiama("get", "?pageSize=100", v).expect(200);
    expect(dellaFamiglia.body.beneficiario).toMatchObject({ tipo: "famiglia", nome: null });
    for (const risposta of [delBambino, dellaFamiglia, elenco]) {
      for (const riservato of [cognome, `Mary ${corsa}`, "2016-03-14"]) expect(JSON.stringify(risposta.body)).not.toContain(riservato);
    }
  });

  it("l'amministratore rimanda la bozza con una nota, il volontario la corregge e la rimanda indietro (AC-06)", async () => {
    const v = "volontario-abilitato";
    const { body: bozza } = await chiama("post", "", v).send(valida()).expect(201);
    expect(bozza.notaRimando).toBeNull();
    const rimanda = (nota: unknown, chi = "admin") => chiama("post", `/${bozza.id}/rimando`, chi).send({ nota });
    await rimanda(" ").expect(400);
    await rimanda("Prova", v).expect(403);
    await rimanda(" Aggiungi la scuola. ").expect(200);
    expect((await chiama("get", `/${bozza.id}`, v).expect(200)).body.notaRimando).toBe("Aggiungi la scuola.");
    await chiama("patch", `/${bozza.id}`, v).send({ storia: "Va alla scuola di Lira." }).expect(200);
    expect((await chiama("delete", `/${bozza.id}/rimando`, v).expect(200)).body).toMatchObject({ notaRimando: null, storia: "Va alla scuola di Lira." });
    const righe = await prisma.registroModifiche.findMany({ where: { record_id: bozza.id, campo: "nota_rimando" }, orderBy: { creato_il: "asc" } });
    expect(righe.map((r) => [r.valore_precedente, r.valore_nuovo, r.utente_id])).toEqual([[null, "Aggiungi la scuola.", id.admin], ["Aggiungi la scuola.", null, id[v]]]);

    await prisma.richiesta.update({ where: { id: bozza.id }, data: { stato: "aperta" } });
    await rimanda("Tardi").expect(409);
    await chiama("delete", `/${bozza.id}/rimando`, v).expect(409);
  });

  it("chi non è abilitato resta fuori", async () => {
    for (const chi of ["volontario", "ospite"]) {
      await chiama("get", "", chi).expect(403);
      await chiama("get", "/beneficiari?testo=joseph", chi).expect(403);
      await chiama("post", "", chi).send(valida()).expect(403);
    }
    await request(http).get("/api/v1/richieste").expect(401);
  });
});
