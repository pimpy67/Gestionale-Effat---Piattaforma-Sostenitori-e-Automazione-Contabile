import { randomBytes } from "node:crypto";
import { mkdtemp, rm } from "node:fs/promises";
import type { Server } from "node:http";
import os from "node:os";
import path from "node:path";
import { INestApplication, type INestApplicationContext } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import type { Ruolo } from "@prisma/client";
import request from "supertest";
import { AppModule } from "../src/app.module";
import { configuraApp } from "../src/comune/configura-app";
import { PrismaService } from "../src/comune/database/prisma.service";
import { GIORNO } from "../src/comune/orologio/orologio";
import { ServizioSessioni } from "../src/moduli/accessi/applicazione/servizio-sessioni";
import { RepositoryUtenti } from "../src/moduli/accessi/dati/repository-utenti";
import { PreseInCarico } from "../src/moduli/interventi/applicazione/prese-in-carico";
import { InvioEmail } from "../src/moduli/notifiche/applicazione/invio-email";
import { WorkerModule } from "../src/worker.module";

// Consegne delle voci fisse e "Cose da fare". Richiede un PostgreSQL con le migrazioni applicate. Dati fittizi.
class PostinoFinto extends InvioEmail {
  async invia(): Promise<void> {}
}
const corsa = randomBytes(4).toString("hex");
const PNG = Buffer.from("89504e470d0a1a0a0000000d49484452", "hex");
const giorniFa = (n: number) => new Date(Date.now() - n * GIORNO);

describe("consegne e cose da fare (VOL-01 AC-04, VOL-03, FR-INT-08)", () => {
  let app: INestApplication;
  let worker: INestApplicationContext;
  let http: Server;
  let prisma: PrismaService;
  let cartella: string;
  let numero = parseInt(corsa, 16);
  let capitolo: string;
  let admin: Persona;
  let vera: Persona;
  let ugo: Persona;
  type Persona = { id: string; bearer: string };

  beforeAll(async () => {
    cartella = await mkdtemp(path.join(os.tmpdir(), "effata-consegne-"));
    process.env.CARTELLA_FILE = cartella;
    const modulo = await Test.createTestingModule({ imports: [AppModule] }).overrideProvider(InvioEmail).useValue(new PostinoFinto()).compile();
    app = modulo.createNestApplication();
    configuraApp(app);
    await app.init();
    worker = await Test.createTestingModule({ imports: [WorkerModule] }).overrideProvider(InvioEmail).useValue(new PostinoFinto()).compile();
    http = app.getHttpServer();
    prisma = app.get(PrismaService);
    capitolo = (await prisma.capitolo.create({ data: { nome: `Consegne ${corsa}` } })).id;
    admin = await persona("Anna", ["amministratore"]);
    vera = await persona("Vera", ["volontario"], ["carica_prove"]);
    ugo = await persona("Ugo", ["volontario"], ["carica_prove", "aggiorna_schede", "prepara_richieste"]);
  });
  afterAll(async () => {
    await worker?.close();
    await app?.close();
    await rm(cartella, { recursive: true, force: true });
  });

  async function persona(nome: string, ruoli: Ruolo[] = ["sostenitore"], permessi: string[] = []): Promise<Persona> {
    const email = `${nome.toLowerCase()}.${++numero}@esempio.invalid`;
    const { id } = await prisma.utente.create({ data: { nome, cognome: "Rossi", email, email_confermata_il: new Date(), hash_password: "x", ruoli: { create: ruoli.map((ruolo) => ({ ruolo })) }, permessi: { create: permessi.map((azione) => ({ azione })) } } });
    const { tokenAccesso } = await app.get(ServizioSessioni).apriPerUtente((await app.get(RepositoryUtenti).trovaPerId(id))!);
    return { id, bearer: `Bearer ${tokenAccesso}` };
  }
  const chiama = (metodo: "get" | "post" | "delete", rotta: string, chi: Persona, corpo?: object) => {
    const r = request(http)[metodo](`/api/v1/${rotta}`).set("Authorization", chi.bearer);
    return corpo ? r.send(corpo) : r;
  };
  async function famiglia(consenso = true) {
    const n = ++numero;
    const f = await prisma.famiglia.create({ data: { codice: `FAM-${n}`, genitore_tutore: "Mary Segreto", villaggio: `Villaggio${n}`, distretto: "Lira" } });
    await prisma.moduloConsenso.create({ data: { famiglia_id: f.id, firmato_il: new Date("2026-01-01"), raccolto_da: "Prova", percorso_file: "x.pdf", consenso_padrino: consenso } });
    const bambino = await prisma.bambino.create({ data: { codice: `BAM-${n}`, nome: `Joseph${n}`, cognome: "Segreto", data_nascita: new Date("2018-05-09"), famiglia_id: f.id, villaggio: f.villaggio } });
    return { ...f, codice: f.codice!, bambino };
  }
  const categoria = async (tipo: "voce_fissa" | "richiesta_personale" = "voce_fissa", voci: string[] = []) => (await prisma.categoria.create({ data: { nome: `Materassi ${++numero}`, tipo, capitolo_id: capitolo, voci_checklist: { create: voci.map((nome, ordine) => ({ nome, ordine })) } } })).id;
  async function dona(chi: Persona, categoria_id: string, importo = 2000, stato: "impegno" | "dichiarata" | "annullata" = "dichiarata") {
    const sostenitore = await prisma.sostenitore.upsert({ where: { utente_id: chi.id }, create: { utente_id: chi.id, nome: "Dona", cognome: "Rossi", tipo: "persona" }, update: {} });
    return prisma.donazione.create({ data: { sostenitore_id: sostenitore.id, importo_centesimi: importo, metodo: "bonifico", stato, motivo_annullamento: stato === "annullata" ? "Prova" : null, pagata_il: giorniFa(3), quote: { create: [{ capitolo_id: capitolo, categoria_id, importo_centesimi: importo }] } } });
  }
  // Un aiuto pagato per un bambino, aperto da tanti giorni.
  async function aiuto(giorni = 1) {
    const f = await famiglia();
    const { id } = await prisma.intervento.create({ data: { categoria_id: await categoria("richiesta_personale"), bambino_id: f.bambino.id, costo_centesimi: 5000, creato_il: giorniFa(giorni), prove: { create: [{ nome: "Foto della consegna", ordine: 1 }] } } });
    return { id, f };
  }
  const cose = async (chi: Persona, filtri = "") => (await chiama("get", `cose-da-fare?pageSize=100${filtri}`, chi).expect(200)).body as { items: { tipo: string; id: string; dal: string; incaricato: string | null; mia: boolean; dettaglio: string | null }[]; totalItems: number };
  const carica = (id: string, provaId: string) => request(http).post(`/api/v1/interventi/${id}/prove/${provaId}/file`).set("Authorization", vera.bearer).attach("file", PNG, "foto.png");

  it("una consegna raccoglie tutte le donazioni della voce ancora da rendicontare (VOL-01 AC-04, SOS-07 AC-08)", async () => {
    const [materassi, f, lia, elio] = [await categoria(), await famiglia(), await persona("Lia"), await persona("Elio")];
    await dona(lia, materassi, 2000);
    await dona(elio, materassi, 3000);
    await dona(await persona("Zoe"), materassi, 9000, "impegno"); // non ancora pagata
    await dona(await persona("Ivo"), materassi, 9000, "annullata");
    expect((await chiama("get", "me/sostegni", lia).expect(200)).body).toMatchObject({ inAttesa: [{ importoCentesimi: 2000 }], interventi: [] });
    const attesa = (await chiama("get", "consegne/in-attesa", vera).expect(200)).body as { categoriaId: string; donazioni: number }[];
    expect(attesa.find((v) => v.categoriaId === materassi)).toMatchObject({ donazioni: 2 });

    const { body } = await chiama("post", "consegne", vera, { categoriaId: materassi, codiceFamiglia: f.codice }).expect(201);
    expect(body).toMatchObject({ consegna: true, stato: "realizzato", beneficiario: f.codice, proveMancanti: ["Foto della consegna"] });
    expect((await prisma.intervento.findUniqueOrThrow({ where: { id: body.id } })).costo_centesimi).toBe(5000);
    const { body: dopo } = await carica(body.id, body.prove[0].id).expect(201);
    expect(dopo.stato).toBe("rendicontato");
    for (const chi of [lia, elio]) {
      expect((await chiama("get", "me/sostegni", chi).expect(200)).body).toMatchObject({ inAttesa: [], interventi: [{ id: body.id, stato: "rendicontato" }] });
      const { body: mio } = await chiama("get", `me/interventi/${body.id}`, chi).expect(200);
      expect(mio).toMatchObject({ consegna: true, consensoFoto: true });
      expect(JSON.stringify(mio)).not.toContain(f.codice); // chi dona non sa quale famiglia
      await chiama("get", `media/${mio.prove[0].file[0].id}`, chi).expect(200);
    }
    // Chi dona dopo aspetta la consegna successiva.
    const tardi = await persona("Tea");
    await dona(tardi, materassi);
    expect((await chiama("get", "me/sostegni", tardi).expect(200)).body.inAttesa).toHaveLength(1);
    await chiama("get", `me/interventi/${body.id}`, tardi).expect(404);
  });

  it("famiglia obbligatoria, niente consegne vuote o doppie, solo con il permesso", async () => {
    const [materassi, f] = [await categoria(), await famiglia()];
    const consegna = (chi: Persona, corpo: object) => chiama("post", "consegne", chi, corpo);
    await consegna(vera, { categoriaId: materassi, codiceFamiglia: f.codice }).expect(409);
    await dona(await persona("Lia"), materassi);
    await consegna(vera, { categoriaId: materassi }).expect(400);
    await consegna(vera, { categoriaId: materassi, codiceFamiglia: "FAM-NO" }).expect(404);
    const senza = await persona("Pia", ["volontario"], ["aggiorna_schede"]);
    for (const chi of [senza, await persona("Lea")]) {
      await consegna(chi, { categoriaId: materassi, codiceFamiglia: f.codice }).expect(403);
      await chiama("get", "consegne/in-attesa", chi).expect(403);
      await chiama("get", `consegne/famiglie?testo=${f.codice}`, chi).expect(403);
    }
    const insieme = await Promise.all([vera, ugo].map((chi) => consegna(chi, { categoriaId: materassi, codiceFamiglia: f.codice })));
    expect(insieme.map((r) => r.status).sort()).toEqual([201, 409]);
  });

  it("la famiglia si cerca per codice, villaggio o nome del bambino, senza dati riservati", async () => {
    const f = await famiglia(false);
    for (const testo of [f.codice, f.villaggio, f.bambino.nome]) {
      const { body } = await chiama("get", `consegne/famiglie?testo=${testo}`, vera).expect(200);
      expect(body).toEqual([{ codice: f.codice, villaggio: f.villaggio, bambini: [f.bambino.nome], consensoFoto: false }]);
    }
    expect((await chiama("get", "consegne/famiglie?testo=Segreto", vera).expect(200)).body).toEqual([]);
  });

  it("una consegna sbagliata si annulla finché non ha prove, e le donazioni tornano in attesa", async () => {
    const [materassi, f, lia] = [await categoria(), await famiglia(), await persona("Lia")];
    const donazione = await dona(lia, materassi);
    const apri = async () => (await chiama("post", "consegne", vera, { categoriaId: materassi, codiceFamiglia: f.codice }).expect(201)).body;
    const annulla = () => chiama("post", `donazioni/${donazione.id}/annullamento`, admin, { motivo: "Bonifico mai arrivato" });
    const sbagliata = await apri();
    await annulla().expect(409); // già consegnata
    await chiama("delete", `consegne/${sbagliata.id}`, vera).expect(204);
    expect((await chiama("get", "me/sostegni", lia).expect(200)).body.inAttesa).toHaveLength(1);
    const giusta = await apri();
    await carica(giusta.id, giusta.prove[0].id).expect(201);
    await chiama("delete", `consegne/${giusta.id}`, vera).expect(409);
    const { id } = await aiuto();
    await chiama("delete", `consegne/${id}`, vera).expect(409); // non è una consegna: è un aiuto per una persona
  });

  it("ogni volontario vede solo i tipi dei suoi permessi, dal più vecchio (VOL-03 AC-01, AC-02, AC-04)", async () => {
    const [nuovo, vecchio] = [await aiuto(1), await aiuto(60)];
    const [fermo, seguito] = [await famiglia(), await famiglia()];
    await prisma.bambino.updateMany({ where: { id: { in: [fermo.bambino.id, seguito.bambino.id] } }, data: { creato_il: giorniFa(300) } });
    await prisma.contenuto.create({ data: { bambino_id: seguito.bambino.id, tipo: "foto", percorso_file: "x.png", autore_id: ugo.id } });
    const bozza = async (chi: Persona, storia = "") => {
      const r = await prisma.richiesta.create({ data: { categoria_id: await categoria("richiesta_personale"), bambino_id: fermo.bambino.id, titolo: "Una bozza", storia, costo_centesimi: 1000 } });
      await prisma.registroModifiche.create({ data: { utente_id: chi.id, tabella: "richiesta", record_id: r.id, campo: "creazione" } });
      return r.id;
    };
    const [mia, altrui, completa] = [await bozza(ugo), await bozza(vera), await bozza(ugo, "Una storia")];

    const diVera = (await cose(vera)).items;
    expect(new Set(diVera.map((c) => c.tipo))).toEqual(new Set(["prove"]));
    const ids = diVera.map((c) => c.id);
    expect(ids.indexOf(vecchio.id)).toBeLessThan(ids.indexOf(nuovo.id));
    expect(diVera.find((c) => c.id === nuovo.id)).toMatchObject({ dettaglio: "Foto della consegna", incaricato: null });

    const diUgo = (await cose(ugo)).items;
    const idUgo = diUgo.map((c) => c.id);
    expect(idUgo).toEqual(expect.arrayContaining([nuovo.id, fermo.bambino.codice, mia]));
    for (const no of [seguito.bambino.codice, altrui, completa]) expect(idUgo).not.toContain(no);
    const date = diUgo.map((c) => c.dal);
    expect(date).toEqual([...date].sort());
    expect((await cose(admin)).items.map((c) => c.id)).toEqual(expect.arrayContaining([mia, altrui]));
    await chiama("get", "cose-da-fare", await persona("Lea")).expect(403);
  });

  it("filtri per tipo e villaggio, e pagine (AC-05)", async () => {
    const { id, f } = await aiuto();
    await prisma.bambino.update({ where: { id: f.bambino.id }, data: { creato_il: giorniFa(300) } });
    const v = `&villaggio=${f.villaggio.toUpperCase()}`;
    expect((await cose(ugo, v)).items.map((c) => c.id)).toEqual([f.bambino.codice, id]);
    expect((await cose(ugo, `${v}&tipo=prove`)).items.map((c) => c.id)).toEqual([id]);
    expect((await cose(vera, `${v}&tipo=scheda`)).items).toEqual([]);
    const { body } = await chiama("get", `cose-da-fare?pageSize=1&page=2${v}`, ugo).expect(200);
    expect([body.totalItems, body.items.map((c: { id: string }) => c.id)]).toEqual([2, [id]]);
    await chiama("get", "cose-da-fare?tipo=altro", ugo).expect(400);
    expect((await cose(ugo, "&villaggio=%25")).items).toEqual([]); // il % si cerca così com'è
  });

  it("chi prende in carico blocca la voce; l'amministratore la riassegna (AC-03)", async () => {
    const { id } = await aiuto();
    const rotta = `interventi/${id}/presa-in-carico`;
    const voce = async (chi: Persona) => (await cose(chi, "&tipo=prove")).items.find((c) => c.id === id);
    const insieme = await Promise.all([vera, ugo].map((chi) => chiama("post", rotta, chi, {})));
    expect(insieme.map((r) => r.status).sort()).toEqual([204, 409]);
    const [chi, altro] = insieme[0]!.status === 204 ? [vera, ugo] : [ugo, vera];
    expect(await voce(chi)).toMatchObject({ mia: true });
    expect(await voce(altro)).toMatchObject({ mia: false, incaricato: chi === vera ? "Vera Rossi" : "Ugo Rossi" });
    await chiama("delete", rotta, altro).expect(409);
    await chiama("post", rotta, chi, { utenteId: altro.id }).expect(403);
    await chiama("get", "cose-da-fare/volontari", vera).expect(403);
    expect((await chiama("get", "cose-da-fare/volontari", admin).expect(200)).body.map((v: { id: string }) => v.id)).toEqual(expect.arrayContaining([vera.id, ugo.id]));
    await chiama("post", rotta, admin, { utenteId: (await persona("Lea")).id }).expect(404);
    await chiama("post", rotta, admin, { utenteId: altro.id }).expect(204);
    expect(await voce(altro)).toMatchObject({ mia: true });
    await chiama("delete", rotta, altro).expect(204);
    expect(await voce(chi)).toMatchObject({ incaricato: null });
  });

  it("con l'ultima prova la voce sparisce dall'elenco", async () => {
    const { id } = await aiuto();
    await chiama("post", `interventi/${id}/presa-in-carico`, vera, {}).expect(204);
    await carica(id, (await prisma.prova.findFirstOrThrow({ where: { intervento_id: id } })).id).expect(201);
    expect((await cose(vera)).items.map((c) => c.id)).not.toContain(id);
    expect(await prisma.intervento.findUniqueOrThrow({ where: { id } })).toMatchObject({ presa_in_carico_da: null, presa_in_carico_il: null });
    await chiama("post", `interventi/${id}/presa-in-carico`, vera, {}).expect(409);
  });

  it("dopo 30 giorni senza novità la voce torna libera, con una segnalazione sola (AC-06)", async () => {
    const [ferma, recente, viva] = [await aiuto(60), await aiuto(60), await aiuto(60)];
    const presa = (id: string, giorni: number) => prisma.intervento.update({ where: { id }, data: { presa_in_carico_da: vera.id, presa_in_carico_il: giorniFa(giorni) } });
    await presa(ferma.id, 31);
    await presa(recente.id, 29);
    await presa(viva.id, 31);
    await prisma.prova.create({ data: { intervento_id: viva.id, nome: "Fattura", ordine: 2 } });
    await carica(viva.id, (await prisma.prova.findFirstOrThrow({ where: { intervento_id: viva.id, nome: "Fattura" } })).id).expect(201); // una novità
    await worker.get(PreseInCarico).controlla();
    await worker.get(PreseInCarico).controlla();
    const chi = async (id: string) => (await prisma.intervento.findUniqueOrThrow({ where: { id } })).presa_in_carico_da;
    expect([await chi(ferma.id), await chi(recente.id), await chi(viva.id)]).toEqual([null, vera.id, vera.id]);
    const avvisi = await prisma.segnalazione.findMany({ where: { record_id: ferma.id } });
    expect(avvisi).toHaveLength(1);
    expect(avvisi[0]).toMatchObject({ tipo: "presa_in_carico_scaduta", stato: "aperta", descrizione: expect.stringContaining("Vera Rossi") });
    await chiama("get", "segnalazioni", admin).expect(200);
  });
});
