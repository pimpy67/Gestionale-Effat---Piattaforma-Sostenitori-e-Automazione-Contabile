import { randomBytes, randomUUID } from "node:crypto";
import { mkdtemp, readdir, rm } from "node:fs/promises";
import type { Server } from "node:http";
import os from "node:os";
import path from "node:path";
import { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import type { Ruolo } from "@prisma/client";
import request from "supertest";
import { AppModule } from "../src/app.module";
import { configuraApp } from "../src/comune/configura-app";
import { PrismaService } from "../src/comune/database/prisma.service";
import { GIORNO } from "../src/comune/orologio/orologio";
import { ServizioSessioni } from "../src/moduli/accessi/applicazione/servizio-sessioni";
import { RepositoryUtenti } from "../src/moduli/accessi/dati/repository-utenti";
import { carattereDiControllo } from "../src/moduli/donazioni/dominio/codice-fiscale";
import { PREDEFINITE } from "../src/moduli/impostazioni/dominio/impostazioni";
import { annoDelPrimoPagamento } from "../src/moduli/donazioni/dominio/rinnovi";
import { EmailDaInviare, InvioEmail } from "../src/moduli/notifiche/applicazione/invio-email";
import { PromemoriaImpegni } from "../src/moduli/donazioni/applicazione/promemoria-impegni";
import { WorkerModule } from "../src/worker.module";

// Richiede un PostgreSQL raggiungibile con DATABASE_URL e le migrazioni applicate. Dati fittizi.
class PostinoFinto extends InvioEmail {
  readonly arrivate: EmailDaInviare[] = [];
  async invia(email: EmailDaInviare): Promise<void> {
    this.arrivate.push(email);
  }
  di = (email: string) => this.arrivate.filter((e) => e.indirizzo === email).map((e) => e.modello);
}
const PDF = Buffer.from("%PDF-1.4 quietanza finta");
const corsa = randomBytes(4).toString("hex");
const CF = (() => { const c = "RSSMRA85T10A562"; return c + carattereDiControllo(c); })();

describe("donare con bonifico (SOS-05)", () => {
  let app: INestApplication;
  let http: Server;
  let prisma: PrismaService;
  let cartella: string;
  const postino = new PostinoFinto();
  const id: Record<string, string> = {};
  let numero = parseInt(corsa, 16);
  let persone = 0;
  let admin: string;

  beforeAll(async () => {
    cartella = await mkdtemp(path.join(os.tmpdir(), "effata-quietanze-"));
    process.env.CARTELLA_FILE = cartella;
    process.env.ASSOCIAZIONE_IBAN = "IT00 X000 0000 0000 0000 0000 000";
    const modulo = await Test.createTestingModule({ imports: [AppModule] }).overrideProvider(InvioEmail).useValue(postino).compile();
    app = modulo.createNestApplication();
    configuraApp(app);
    await app.init();
    http = app.getHttpServer();
    prisma = app.get(PrismaService);
    const capitolo = await prisma.capitolo.create({ data: { nome: `Donazioni ${corsa}` } });
    const categoria = async (nome: string, tipo: "richiesta_personale" | "voce_fissa", listino: number, adozione = false) =>
      (await prisma.categoria.create({ data: { nome: `${nome} ${corsa}`, tipo, capitolo_id: capitolo.id, costo_listino_centesimi: listino, adozione } })).id;
    id.adozione = await categoria("Adozione", "richiesta_personale", 18000, true);
    id.carrozzina = await categoria("Carrozzina", "richiesta_personale", 25000);
    id.galline = await categoria("Galline", "voce_fissa", 1000);
    id.famiglia = (await prisma.famiglia.create({ data: { genitore_tutore: `Mary ${corsa}`, villaggio: "Lira", distretto: "Lira" } })).id;
    admin = (await persona("Anna", ["amministratore"])).bearer;
  });
  afterAll(async () => {
    await app.close();
    await rm(cartella, { recursive: true, force: true });
  });

  async function persona(nome: string, ruoli: Ruolo[] = ["simpatizzante"]) {
    const email = `${nome.toLowerCase()}.${++persone}.${corsa}@esempio.invalid`;
    const utente = await prisma.utente.create({ data: { nome, cognome: "Rossi", email, email_confermata_il: new Date(), hash_password: "x", ruoli: { create: ruoli.map((ruolo) => ({ ruolo })) } } });
    const { tokenAccesso } = await app.get(ServizioSessioni).apriPerUtente((await app.get(RepositoryUtenti).trovaPerId(utente.id))!);
    return { id: utente.id, email, bearer: `Bearer ${tokenAccesso}` };
  }
  async function bambino() {
    return (await prisma.bambino.create({ data: { codice: `BAM-${++numero}`, nome: "Grace", cognome: "Segreto", data_nascita: new Date("2018-05-01"), famiglia_id: id.famiglia!, villaggio: "Lira" } })).id;
  }
  async function richiesta(tipo: "adozione" | "carrozzina" = "carrozzina", bambinoId?: string) {
    const codice = `RIC-${++numero}`;
    const riga = await prisma.richiesta.create({
      data: { codice, categoria_id: id[tipo]!, ...(tipo === "adozione" ? { bambino_id: bambinoId ?? (await bambino()) } : { famiglia_id: id.famiglia! }), titolo: "Aiuto", storia: "Prova", costo_centesimi: tipo === "adozione" ? 18000 : 25000, stato: "aperta" },
    });
    return { id: riga.id, codice, bambinoId: riga.bambino_id };
  }
  const checkout = (bearer: string, voci: object[], altro: object = {}, chiave?: string) => {
    const r = request(http).post("/api/v1/checkout").set("Authorization", bearer);
    if (chiave) void r.set("Idempotency-Key", chiave);
    return r.send({ voci, metodo: "bonifico", regolaAccettata: true, ...altro });
  };
  const ieri = () => new Date(Date.now() - GIORNO).toISOString().slice(0, 10);
  const quietanza = (bearer: string, donazione: string, importoCentesimi: number, data = ieri(), file = PDF) =>
    request(http).post(`/api/v1/donazioni/${donazione}/quietanza`).set("Authorization", bearer).field("importoCentesimi", String(importoCentesimi)).field("data", data).attach("quietanza", file, "q.pdf");
  async function impegno(bearer: string, ...codici: string[]): Promise<string> {
    return (await checkout(bearer, codici.map((voce) => ({ voce }))).expect(201)).body.id;
  }
  const annulla = async (donazione: string, bearer: string) => request(http).post(`/api/v1/donazioni/${donazione}/annullamento`).set("Authorization", bearer).send({ motivo: "Bonifico mai arrivato" });
  const statoRichiesta = async (r: { id: string }) => (await prisma.richiesta.findUniqueOrThrow({ where: { id: r.id } })).stato;

  it("dal carrello all'adozione: IBAN e causale, quietanza, conferma (AC-01, AC-02)", async () => {
    const mario = await persona("Mario");
    const r = await richiesta("adozione");
    const come = (metodo: "get" | "patch", rotta: string) => request(http)[metodo](`/api/v1/me/${rotta}`).set("Authorization", mario.bearer);
    await come("patch", "dati-fiscali").send({ codiceFiscale: CF.toLowerCase(), telefono: "+39 333 1234567" }).expect(200);
    await request(http).post("/api/v1/me/carrello").set("Authorization", mario.bearer).send({ voce: r.codice }).expect(204);
    const { body } = await checkout(mario.bearer, [{ voce: r.codice }]).expect(201);
    const { codice } = await prisma.bambino.findUniqueOrThrow({ where: { id: r.bambinoId! } });
    expect(body).toMatchObject({ stato: "impegno", importoCentesimi: 18000, causale: `EROGAZIONE LIBERALE - CF ${CF} - ADOZIONE ${codice}`, conto: { iban: "IT00X0000000000000000000000" } });
    expect((await come("get", "carrello").expect(200)).body.voci).toEqual([]);
    expect(await statoRichiesta(r)).toBe("aperta"); // l'impegno non prenota

    const caricata = await quietanza(mario.bearer, body.id, 18000).expect(201);
    expect(caricata.body).toMatchObject({ stato: "dichiarata", conQuietanza: true, quote: [{ nome: `Adozione di Grace, anno ${annoDelPrimoPagamento(ieri(), PREDEFINITE.rinnovo)}` }] });
    expect(JSON.stringify(caricata.body)).not.toContain("Segreto");
    expect(await statoRichiesta(r)).toBe("sostenuta");
    const adozione = await prisma.adozione.findFirstOrThrow({ where: { richiesta_id: r.id }, include: { annualita: true, sostenitore: true } });
    expect(adozione).toMatchObject({ stato: "attiva", importo_annuale_centesimi: 18000, sostenitore: { utente_id: mario.id }, annualita: [{ stato: "pagata", anno: annoDelPrimoPagamento(ieri(), PREDEFINITE.rinnovo) }] });
    expect((await prisma.ruoloUtente.findMany({ where: { utente_id: mario.id } })).map((x) => x.ruolo)).toEqual(["sostenitore"]);
    expect(postino.di(mario.email)).toEqual(["istruzioni-bonifico", "conferma-donazione"]);
    await quietanza(mario.bearer, body.id, 18000).expect(409);
  });

  it("due quietanze nello stesso momento: uno sostiene, l'altro ha il credito solidale (FR-CAR-01, FR-CAR-02)", async () => {
    for (const tipo of ["carrozzina", "adozione"] as const) {
      const r = await richiesta(tipo);
      const due = [await persona("Uno"), await persona("Due")];
      const impegni = [await impegno(due[0]!.bearer, r.codice), await impegno(due[1]!.bearer, r.codice)];
      const importo = tipo === "adozione" ? 18000 : 25000;
      const esiti = await Promise.all(impegni.map((d, i) => quietanza(due[i]!.bearer, d, importo)));
      expect(esiti.map((e) => e.status)).toEqual([201, 201]);
      const crediti = esiti.flatMap((e) => e.body.crediti);
      expect(crediti).toHaveLength(1);
      expect(crediti[0]).toMatchObject({ importoCentesimi: importo, stato: "attivo" });
      expect(await prisma.quotaDonazione.count({ where: { richiesta_id: r.id } })).toBe(1);
    }
  });

  it("due richieste diverse per lo stesso bambino pagate insieme: una sola adozione attiva (FR-ADO-01)", async () => {
    const b = await bambino();
    const [r1, r2] = [await richiesta("adozione", b), await richiesta("adozione", b)];
    const [a, c] = [await persona("Ada"), await persona("Ciro")];
    const [d1, d2] = [await impegno(a.bearer, r1.codice), await impegno(c.bearer, r2.codice)];
    const esiti = await Promise.all([quietanza(a.bearer, d1, 18000), quietanza(c.bearer, d2, 18000)]);
    expect(esiti.map((e) => e.status)).toEqual([201, 201]);
    expect(await prisma.adozione.count({ where: { bambino_id: b, stato: "attiva" } })).toBe(1);
    expect(esiti.flatMap((e) => e.body.crediti)).toHaveLength(1);
  });

  it("due richieste perse nello stesso bonifico: un credito per ognuna, la voce fissa va a buon fine (FR-CAR-02)", async () => {
    const [r1, r2] = [await richiesta("carrozzina"), await richiesta("adozione")];
    const [lento, veloce] = [await persona("Lento"), await persona("Veloce")];
    const suo = (await checkout(lento.bearer, [{ voce: r1.codice }, { voce: r2.codice }, { voce: id.galline, importoCentesimi: 1000 }]).expect(201)).body.id;
    await quietanza(veloce.bearer, await impegno(veloce.bearer, r1.codice, r2.codice), 43000).expect(201);
    const { body } = await quietanza(lento.bearer, suo, 44000).expect(201);
    expect(body.crediti.map((c: { importoCentesimi: number; categoria: string }) => [c.importoCentesimi, c.categoria])).toEqual([[25000, `Carrozzina ${corsa}`], [18000, `Adozione ${corsa}`]]);
    expect(body.quote.filter((q: { statoAiuto: string | null }) => q.statoAiuto === "in_attesa_di_consegna")).toHaveLength(1);
    expect(await prisma.segnalazione.count({ where: { record_id: suo } })).toBe(0);
    const { testo } = postino.arrivate.at(-1)!;
    expect(testo).toMatch(/250,00.*Carrozzina[^]*180,00.*Adozione/);
    expect(testo).not.toContain("ti contatterà");
    expect((await annulla(suo, admin)).status).toBe(200);
    expect(await prisma.creditoSolidale.count({ where: { donazione_id: suo } })).toBe(0);
  });

  it("dopo il pagamento l'aiuto ha la cartolina da regalare, con il tipo di aiuto e mai il beneficiario (FR-CAT-03)", async () => {
    const foto = Object.fromEntries((["galline", "adozione"] as const).map((c) => [c, randomUUID()]));
    for (const [c, f] of Object.entries(foto)) await prisma.categoria.update({ where: { id: id[c] }, data: { percorso_foto: `categorie/${f}.jpg` } });
    const { bearer } = await persona("Regalo");
    const { body } = await checkout(bearer, [{ voce: id.galline, importoCentesimi: 1000 }, { voce: (await richiesta("adozione")).codice }]).expect(201);
    expect(body.quote.map((q: { cartolina: unknown }) => q.cartolina)).toEqual([null, null]); // è solo un impegno
    const pagata = await quietanza(bearer, body.id, 19000).expect(201);
    const cartoline = pagata.body.quote.map((q: { cartolina: unknown }) => q.cartolina);
    expect(cartoline).toHaveLength(2);
    expect(cartoline).toEqual(expect.arrayContaining([{ categoria: `Galline ${corsa}`, fotoId: foto.galline }, { categoria: `Adozione ${corsa}`, fotoId: foto.adozione }]));
    await prisma.categoria.updateMany({ where: { id: { in: [id.galline!, id.adozione!] } }, data: { percorso_foto: null } });
  });

  it("importo diverso: il di più va in cassa, il di meno è una segnalazione (AC-05)", async () => {
    const { bearer } = await persona("Importi");
    const piu = await impegno(bearer, (await richiesta()).codice);
    expect((await quietanza(bearer, piu, 27000).expect(201)).body.quote.map((q: { importoCentesimi: number }) => q.importoCentesimi).sort()).toEqual([2000, 25000]);
    const meno = await impegno(bearer, (await richiesta()).codice);
    await quietanza(bearer, meno, 10000).expect(201);
    expect(await prisma.segnalazione.count({ where: { record_id: meno, tipo: "quietanza_importo_minore" } })).toBe(1);
  });

  it("l'amministratore registra il bonifico visto sul conto, senza quietanza (AC-09)", async () => {
    const [chi, tardi] = [await persona("Conto"), await persona("Tardi")];
    const r = await richiesta();
    const [d, d2] = [await impegno(chi.bearer, r.codice), await impegno(tardi.bearer, r.codice)];
    const ricevuto = (donazione: string, bearer: string, corpo: object = {}) => request(http).post(`/api/v1/donazioni/${donazione}/pagamento-ricevuto`).set("Authorization", bearer).send({ importoCentesimi: 24000, data: ieri(), ...corpo });
    await ricevuto(d, chi.bearer).expect(403);
    await ricevuto(d, (await persona("Vera", ["volontario"])).bearer).expect(403);
    await ricevuto(d, admin, { data: "2099-01-01" }).expect(400);
    await ricevuto(d, admin, { importoCentesimi: 0 }).expect(400);
    await ricevuto("0190a000-0000-7000-8000-000000000000", admin).expect(404);
    // La quietanza e la registrazione insieme: ne vale una sola.
    const insieme = await Promise.all([ricevuto(d, admin), ricevuto(d, admin)]);
    expect(insieme.map((x) => x.status).sort()).toEqual([200, 409]);
    expect(insieme.find((x) => x.status === 200)!.body).toMatchObject({ stato: "dichiarata", conQuietanza: false, importoCentesimi: 24000, crediti: [] });
    expect(await statoRichiesta(r)).toBe("sostenuta");
    expect(await prisma.segnalazione.count({ where: { record_id: d, tipo: "quietanza_importo_minore" } })).toBe(1);
    expect(postino.di(chi.email)).toEqual(["istruzioni-bonifico", "conferma-donazione"]);
    expect((await prisma.ruoloUtente.findMany({ where: { utente_id: chi.id } })).map((x) => x.ruolo)).toEqual(["sostenitore"]);
    expect((await prisma.registroModifiche.findFirstOrThrow({ where: { record_id: d, campo: "stato" }, include: { utente: true } })).utente!.nome).toBe("Anna");

    // Poi la conferma, a mano: una volta sola, e da lì non si annulla più (AMM-04 AC-10, FR-DON-02).
    const conferma = (donazione: string, bearer: string) => request(http).post(`/api/v1/donazioni/${donazione}/conferma`).set("Authorization", bearer);
    await conferma(d, chi.bearer).expect(403);
    await conferma(d, (await persona("Vito", ["volontario"])).bearer).expect(403);
    await conferma(d2, admin).expect(409); // è ancora un impegno
    await conferma("0190a000-0000-7000-8000-000000000000", admin).expect(404);
    const due = await Promise.all([conferma(d, admin), conferma(d, admin)]);
    expect(due.map((x) => x.status).sort()).toEqual([200, 409]);
    expect(due.find((x) => x.status === 200)!.body.stato).toBe("confermata");
    expect((await prisma.donazione.findUniqueOrThrow({ where: { id: d } })).confermata_il).not.toBeNull();
    expect(await prisma.registroModifiche.count({ where: { record_id: d, valore_nuovo: { contains: "confermata" } } })).toBe(1);
    await request(http).post(`/api/v1/donazioni/${d}/annullamento`).set("Authorization", admin).send({ motivo: "Prova" }).expect(409);
    await quietanza(chi.bearer, d, 25000).expect(409);
    expect((await ricevuto(d2, admin, { importoCentesimi: 25000 }).expect(200)).body.crediti).toHaveLength(1);
  });

  it("chi dona annulla il bonifico non ancora fatto, e solo il suo (AC-08)", async () => {
    const [chi, altro] = [await persona("Ripensa"), await persona("Altro")];
    const r = await richiesta();
    const annullaMia = (donazione: string, bearer: string) => request(http).post(`/api/v1/me/donazioni/${donazione}/annullamento`).set("Authorization", bearer);
    const d = await impegno(chi.bearer, r.codice);
    await annullaMia(d, altro.bearer).expect(404);
    expect((await annullaMia(d, chi.bearer).expect(200)).body).toMatchObject({ stato: "annullata", motivoAnnullamento: expect.stringContaining("Annullata") });
    await annullaMia(d, chi.bearer).expect(409);
    expect(await prisma.preferito.count({ where: { utente_id: chi.id, richiesta_id: r.id } })).toBe(1);
    const d2 = await impegno(chi.bearer, r.codice); // può ripensarci di nuovo
    await quietanza(chi.bearer, d2, 25000).expect(201);
    await annullaMia(d2, chi.bearer).expect(409);
    expect(await statoRichiesta(r)).toBe("sostenuta");
  });

  it("voce fissa: resta in attesa di consegna e disponibile per altri (FR-INT-08)", async () => {
    const { bearer } = await persona("Fissa");
    await checkout(bearer, [{ voce: id.galline, importoCentesimi: 1500 }]).expect(400);
    const { body } = await checkout(bearer, [{ voce: id.galline, importoCentesimi: 3000 }]).expect(201);
    expect((await quietanza(bearer, body.id, 3000).expect(201)).body.quote[0].statoAiuto).toBe("in_attesa_di_consegna");
    await checkout(bearer, [{ voce: id.galline, importoCentesimi: 1000 }]).expect(201);
  });

  it("regola da accettare, doppioni e doppio tocco (AC-07, cap. 11.3)", async () => {
    const { bearer } = await persona("Tocco");
    const r = await richiesta();
    const voci = [{ voce: r.codice }];
    await checkout(bearer, voci, { regolaAccettata: false }).expect(400);
    await checkout(bearer, []).expect(400);
    await checkout(bearer, [...voci, ...voci]).expect(400);
    await checkout(bearer, voci, {}, "corta").expect(400);
    const chiave = `chiave-${corsa}`;
    const insieme = await Promise.all([1, 2, 3].map(() => checkout(bearer, voci, {}, chiave)));
    expect(insieme.map((x) => x.status)).toEqual([201, 201, 201]);
    expect(new Set(insieme.map((x) => x.body.id)).size).toBe(1);
    await checkout(bearer, voci).expect(409); // un altro impegno per la stessa richiesta
    await prisma.richiesta.update({ where: { id: r.id }, data: { stato: "sostenuta" } });
    await checkout((await persona("Tardi")).bearer, voci).expect(409);
  });

  it("ognuno tocca solo il suo (AC-06, FR-RUO-02)", async () => {
    const [sua, altro, volontario] = [await persona("Sua"), await persona("Altro"), await persona("Vera", ["volontario"])];
    const d = await impegno(sua.bearer, (await richiesta()).codice);
    await quietanza(altro.bearer, d, 25000).expect(404);
    await quietanza(sua.bearer, d, 25000, ieri(), Buffer.from("testo")).expect(400);
    await quietanza(sua.bearer, d, 25000, "2099-01-01").expect(400);
    await quietanza(sua.bearer, d, 0).expect(400);
    expect((await readdir(path.join(cartella, "quietanze"))).length).toBe(await prisma.quietanza.count({ where: { percorso_file: { startsWith: "quietanze/" }, donazione: { sostenitore: { email: { contains: corsa } } } } }));
    await quietanza(sua.bearer, d, 25000).expect(201);
    const leggi = (rotta: string, bearer: string) => request(http).get(`/api/v1/${rotta}`).set("Authorization", bearer);
    await leggi(`me/donazioni/${d}`, altro.bearer).expect(404);
    await leggi(`donazioni/${d}/quietanza`, altro.bearer).expect(404);
    for (const rotta of ["donazioni", "me/donazioni", `donazioni/${d}/quietanza`]) await leggi(rotta, volontario.bearer).expect(403);
    await leggi("donazioni", sua.bearer).expect(403);
    await leggi(`donazioni/${d}/quietanza`, sua.bearer).expect(200).expect("Content-Type", /pdf/);
    await leggi(`donazioni/${d}/quietanza`, admin).expect(200);
    expect((await leggi("me/donazioni", altro.bearer).expect(200)).body.totalItems).toBe(0);
    const elenco = await leggi("donazioni?stato=dichiarata&pageSize=100", admin).expect(200);
    expect(elenco.body.items.find((x: { id: string }) => x.id === d)).toMatchObject({ sostenitore: "Sua Rossi", email: sua.email });
    await request(http).post("/api/v1/checkout").send({}).expect(401);
  });

  it("l'amministratore annulla e la richiesta torna aperta; se l'aiuto è partito no (AC-04, FR-DON-02)", async () => {
    const { bearer } = await persona("Annulla");
    for (const tipo of ["adozione", "carrozzina"] as const) {
      const r = await richiesta(tipo);
      const d = await impegno(bearer, r.codice);
      await quietanza(bearer, d, tipo === "adozione" ? 18000 : 25000).expect(201);
      expect((await annulla(d, bearer)).status).toBe(403);
      expect((await annulla(d, admin)).body).toMatchObject({ stato: "annullata", motivoAnnullamento: "Bonifico mai arrivato" });
      expect(await statoRichiesta(r)).toBe("aperta");
      expect((await annulla(d, admin)).status).toBe(409);
      await quietanza(bearer, await impegno(bearer, r.codice), 25000).expect(201); // si può sostenere di nuovo
    }
    const r = await richiesta();
    const d = await impegno(bearer, r.codice);
    await quietanza(bearer, d, 25000).expect(201);
    await prisma.intervento.updateMany({ where: { richiesta_id: r.id }, data: { stato: "in_corso" } });
    expect((await annulla(d, admin)).status).toBe(409);
    expect((await prisma.donazione.findUniqueOrThrow({ where: { id: d } })).stato).toBe("dichiarata");
  });

  it("dati fiscali: errori chiari, avente diritto in causale, codice fiscale cambiato con un avviso (SOS-02, FR-SEC-02)", async () => {
    const mario = await persona("Mario");
    const salva = (dati: object) => request(http).patch("/api/v1/me/dati-fiscali").set("Authorization", mario.bearer).send(dati);
    expect((await salva({ codiceFiscale: "RSSMRA85T10A562A" }).expect(400)).body.errors[0].campo).toBe("codiceFiscale");
    expect((await salva({ aventeDiritto: { nome: "Luca", cognome: "Rossi", codiceFiscale: CF } }).expect(400)).body.errors[0].campo).toBe("aventeDiritto.codiceFiscale");
    await salva({ codiceFiscale: CF, opposizioneAgenziaEntrate: true }).expect(200);
    const altro = "RSSMRA86T10A562";
    const prima = await impegno(mario.bearer, (await richiesta()).codice);
    expect(postino.di(mario.email)).not.toContain("codice-fiscale-cambiato");
    const nuovo = altro + carattereDiControllo(altro);
    expect((await salva({ codiceFiscale: nuovo }).expect(200)).body.codiceFiscale).toBe(nuovo);
    await salva({ codiceFiscale: nuovo, telefono: "+39 333 1234567" }).expect(200); // niente di nuovo, niente avviso
    expect(postino.di(mario.email).filter((m) => m === "codice-fiscale-cambiato")).toHaveLength(1);
    expect(postino.arrivate.find((e) => e.modello === "codice-fiscale-cambiato")!.testo).not.toContain(nuovo);
    expect((await prisma.donazione.findUniqueOrThrow({ where: { id: prima } })).avente_diritto_cf).toBe(CF); // le donazioni già fatte non cambiano
    await salva({ codiceFiscale: CF }).expect(200);
    await salva({ aventeDiritto: { nome: "Mario", cognome: "Rossi", codiceFiscale: CF } }).expect(200);
    const { body } = await checkout(mario.bearer, [{ voce: (await richiesta()).codice }]).expect(201);
    expect(body.causale).toContain(`CF ${CF} - MARIO ROSSI -`);
    expect((await salva({ aventeDiritto: null }).expect(200)).body).toMatchObject({ codiceFiscale: CF, aventeDiritto: null, opposizioneAgenziaEntrate: true });
  });

  it("chi è già in archivio con la stessa email si collega, non si duplica (FR-REG-03)", async () => {
    const lia = await persona("Lia");
    const storico = await prisma.sostenitore.create({ data: { nome: "Lia", cognome: "Rossi", email: lia.email, origine: "importato_verifico", padrino_storico: true } });
    await impegno(lia.bearer, (await richiesta()).codice);
    expect((await prisma.sostenitore.findUniqueOrThrow({ where: { id: storico.id } })).utente_id).toBe(lia.id);
  });

  it("promemoria dopo 7 giorni, decadenza dopo 30 con le voci nei preferiti (AC-03)", async () => {
    const [sette, trenta, sei] = [await persona("Sette"), await persona("Trenta"), await persona("Sei")];
    const r = await richiesta();
    const nato = async (chi: { bearer: string }, codice: string, giorni: number) => {
      const d = await impegno(chi.bearer, codice);
      await prisma.donazione.update({ where: { id: d }, data: { creato_il: new Date(Date.now() - giorni * GIORNO - 60_000) } });
      return d;
    };
    await nato(sette, (await richiesta()).codice, 7);
    const vecchio = await nato(trenta, r.codice, 30);
    await nato(sei, (await richiesta()).codice, 6);
    const worker = await Test.createTestingModule({ imports: [WorkerModule] }).overrideProvider(InvioEmail).useValue(postino).compile();
    worker.useLogger(false);
    await worker.init();
    await worker.get(PromemoriaImpegni).controlla();
    await worker.get(PromemoriaImpegni).controlla();
    await worker.close();
    expect(postino.di(sette.email)).toEqual(["istruzioni-bonifico", "promemoria-quietanza"]);
    expect(postino.di(trenta.email)).toEqual(["istruzioni-bonifico", "impegno-decaduto"]);
    expect(postino.di(sei.email)).toEqual(["istruzioni-bonifico"]);
    expect(await prisma.preferito.count({ where: { utente_id: trenta.id, richiesta_id: r.id } })).toBe(1);
    await quietanza(trenta.bearer, vecchio, 25000).expect(409);
  });
});
