import { randomBytes } from "node:crypto";
import type { Server } from "node:http";
import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import type { Ruolo } from "@prisma/client";
import request from "supertest";
import { AppModule } from "../src/app.module";
import { configuraApp } from "../src/comune/configura-app";
import { PrismaService } from "../src/comune/database/prisma.service";
import { GIORNO } from "../src/comune/orologio/orologio";
import { ServizioSessioni } from "../src/moduli/accessi/applicazione/servizio-sessioni";
import { RepositoryUtenti } from "../src/moduli/accessi/dati/repository-utenti";

// Il flusso del lavoro, seguito con una richiesta e un'adozione dall'inizio alla fine. Dati fittizi.
// Nel database ci sono anche i dati degli altri test: si guarda di quanto cambiano i numeri.
const corsa = randomBytes(4).toString("hex");

describe("flusso del lavoro (AMM-07, AMM-01)", () => {
  type Voce = { voce: string; chi: string; numero: number; prime: { titolo: string; dettaglio: string | null }[] };
  let app: INestApplication;
  let http: Server;
  let prisma: PrismaService;
  let n = 0;
  let admin: string;
  let volontario: string;
  const id = { capitolo: "", casa: "", scuola: "", materassi: "", sostenitore: "", senzaModulo: "", famiglia: "" };

  beforeAll(async () => {
    app = (await Test.createTestingModule({ imports: [AppModule] }).compile()).createNestApplication();
    configuraApp(app);
    await app.init();
    http = app.getHttpServer();
    prisma = app.get(PrismaService);
    [admin, volontario] = [await persona("amministratore"), await persona("volontario")];
    id.capitolo = (await prisma.capitolo.create({ data: { nome: `Flusso ${corsa}` } })).id;
    const categoria = async (nome: string, dati: object) => (await prisma.categoria.create({ data: { nome: `${nome} ${corsa}`, tipo: "richiesta_personale", capitolo_id: id.capitolo, costo_listino_centesimi: 15000, ...dati } })).id;
    id.casa = await categoria("Casa", {});
    id.scuola = await categoria("Scuola", { adozione: true });
    id.materassi = await categoria("Materassi", { tipo: "voce_fissa" });
    id.sostenitore = (await prisma.sostenitore.create({ data: { nome: "Lia", cognome: corsa, email: `lia.${corsa}@esempio.invalid` } })).id;
    const famiglia = async (dati: object) => prisma.famiglia.create({ data: { codice: await codice("FAM"), genitore_tutore: "Prova", villaggio: "Lira", distretto: "Lira", ...dati } });
    id.senzaModulo = (await famiglia({})).id;
    id.famiglia = (await famiglia({ moduli_consenso: { create: { firmato_il: new Date("2026-01-01"), raccolto_da: "Prova", percorso_file: "x.pdf", consenso_padrino: true, consenso_pubblicazione: true, consenso_compleanno: false } } })).id;
  });
  afterAll(() => app?.close());

  async function persona(ruolo: Ruolo): Promise<string> {
    const utente = await prisma.utente.create({ data: { nome: "Prova", cognome: corsa, email: `f${++n}.${corsa}@esempio.invalid`, email_confermata_il: new Date(), hash_password: "x", ruoli: { create: { ruolo } } } });
    return `Bearer ${(await app.get(ServizioSessioni).apriPerUtente((await app.get(RepositoryUtenti).trovaPerId(utente.id))!)).tokenAccesso}`;
  }
  const codice = async (tipo: string) => (await prisma.$queryRaw<{ codice: string }[]>`SELECT genera_codice(${tipo}) AS codice`)[0]!.codice;
  const leggi = (rotta: string, chi = admin) => request(http).get(`/api/v1${rotta}`).set("Authorization", chi);
  const voci = async (): Promise<Record<string, Voce>> => Object.fromEntries((await leggi("/flusso").expect(200)).body.passi.flatMap((p: { voci: Voce[] }) => p.voci.map((v) => [v.voce, v])));
  const righe = async (voce: string) => (await leggi(`/vista-insieme/${voce}?pageSize=100`).expect(200)).body.items as { titolo: string; dettaglio: string | null; id: string | null }[];
  const tappe = async (richiesta: string) => Object.fromEntries((await leggi(`/richieste/${richiesta}/percorso`).expect(200)).body.tappe.map((t: { tappa: string; stato: string }) => [t.tappa, t.stato]));
  // Di quanto cambia ogni voce dopo un'azione, solo quelle che cambiano.
  async function cambia(azione: () => Promise<unknown>) {
    const prima = await voci();
    await azione();
    const dopo = await voci();
    return Object.fromEntries(Object.keys(dopo).flatMap((v) => (dopo[v]!.numero === prima[v]!.numero ? [] : [[v, dopo[v]!.numero - prima[v]!.numero]])));
  }
  const bozza = async (dati: object) => (await prisma.richiesta.create({ data: { categoria_id: id.casa, famiglia_id: id.famiglia, titolo: `Richiesta ${++n} ${corsa}`, storia: "Una storia.", costo_centesimi: 15000, ...dati } })).id;
  const paga = (richiesta: string) =>
    prisma.$transaction(async (tx) => {
      const { sostieni } = await import("../src/moduli/donazioni/dati/sostegno");
      const sostegno = await sostieni(tx, richiesta, id.sostenitore, new Date());
      return tx.donazione.create({ data: { sostenitore_id: id.sostenitore, importo_centesimi: 15000, metodo: "bonifico", stato: "dichiarata", pagata_il: new Date("2020-03-01"), quote: { create: { capitolo_id: id.capitolo, richiesta_id: richiesta, importo_centesimi: 15000, ...sostegno } } } });
    });

  it("ogni numero coincide con il suo elenco, con al massimo tre righe in vista (NFR-17)", async () => {
    await bozza({});
    for (const { voce, numero, prime } of Object.values(await voci())) {
      const { body } = await leggi(`/vista-insieme/${voce}?pageSize=1`).expect(200);
      expect([voce, body.totalItems]).toEqual([voce, numero]);
      expect([voce, prime.length]).toEqual([voce, Math.min(3, numero)]);
    }
  });

  it("una richiesta passa da una voce all'altra fino alla consegna, e il percorso la segue", async () => {
    let richiesta = "";
    expect(await cambia(async () => (richiesta = await bozza({ storia: "" })))).toEqual({ bozze_da_completare: 1 });
    expect(await tappe(richiesta)).toMatchObject({ preparata: "adesso", approvata: "dopo" });
    expect(await cambia(() => prisma.richiesta.update({ where: { id: richiesta }, data: { storia: "Ora c'è." } }))).toEqual({ bozze_da_completare: -1, bozze_da_approvare: 1 });

    const approva = () => request(http).post(`/api/v1/richieste/${richiesta}/approvazione`).set("Authorization", admin).expect(200);
    expect(await cambia(async () => void (await approva()))).toEqual({ bozze_da_approvare: -1, richieste_aperte: 1 });
    expect(await tappe(richiesta)).toMatchObject({ approvata: "fatta", sostenuta: "adesso" });

    let donazione = "";
    expect(await cambia(async () => (donazione = (await paga(richiesta)).id))).toEqual({ richieste_aperte: -1, donazioni_da_confermare: 1, prove_mancanti: 1 });
    expect(await tappe(richiesta)).toMatchObject({ sostenuta: "fatta", confermata: "adesso", consegnata: "adesso", raccontata: "dopo" });

    const conferma = () => request(http).post(`/api/v1/donazioni/${donazione}/conferma`).set("Authorization", admin);
    expect(await cambia(async () => expect((await conferma()).status).toBeLessThan(300))).toEqual({ donazioni_da_confermare: -1 });

    const { interventoId, prove, proveFatte } = (await leggi(`/richieste/${richiesta}/percorso`)).body;
    expect([prove, proveFatte]).toEqual([1, 0]);
    const consegna = async () => {
      const prova = await prisma.prova.findFirstOrThrow({ where: { intervento_id: interventoId } });
      await prisma.contenuto.create({ data: { famiglia_id: id.famiglia, prova_id: prova.id, autore_id: (await prisma.utente.findFirstOrThrow()).id, tipo: "foto", percorso_file: "x.jpg" } });
      await prisma.intervento.update({ where: { id: interventoId }, data: { stato: "rendicontato", rendicontato_il: new Date() } });
    };
    expect(await cambia(consegna)).toEqual({ prove_mancanti: -1 });
    expect(Object.values(await tappe(richiesta))).toEqual(Array(6).fill("fatta"));
  });

  it("un'adozione ferma da mesi chiede notizie per il padrino, e una foto nuova la toglie", async () => {
    const vecchia = new Date(Date.now() - 400 * GIORNO);
    const bambino = await prisma.bambino.create({ data: { codice: await codice("BAM"), famiglia_id: id.famiglia, nome: `Joy ${corsa}`, data_nascita: new Date("2018-01-01"), villaggio: "Lira" } });
    const richiesta = await bozza({ categoria_id: id.scuola, famiglia_id: null, bambino_id: bambino.id, stato: "aperta", approvata_il: new Date(), codice: await codice("RIC") });
    await paga(richiesta);
    expect(await tappe(richiesta)).toMatchObject({ consegnata: "fatta", raccontata: "adesso" });
    expect(await cambia(() => prisma.adozione.updateMany({ where: { bambino_id: bambino.id }, data: { inizio: vecchia } }))).toEqual({ adozioni_senza_notizie: 1 });
    const foto = async () => prisma.contenuto.create({ data: { bambino_id: bambino.id, autore_id: (await prisma.utente.findFirstOrThrow()).id, tipo: "foto", percorso_file: "x.jpg" } });
    expect(await cambia(foto)).toEqual({ adozioni_senza_notizie: -1 });
    expect(await tappe(richiesta)).toMatchObject({ raccontata: "fatta" });
  });

  it("un bambino appena creato aspetta la conferma della scheda", async () => {
    const nuovo = () => prisma.bambino.create({ data: { famiglia_id: id.famiglia, nome: `Ben ${corsa}`, data_nascita: new Date("2019-01-01"), villaggio: "Lira" } });
    expect(await cambia(nuovo)).toEqual({ bambini_da_confermare: 1 });
    expect((await righe("bambini_da_confermare")).find((r) => r.titolo === `Ben ${corsa}`)?.id).toBe(id.famiglia);
  });

  it("le voci fisse pagate fanno una riga per tipo; una bozza senza modulo dice che cosa manca", async () => {
    const dona = (quota: number) => prisma.donazione.create({ data: { sostenitore_id: id.sostenitore, importo_centesimi: quota, metodo: "carta", stato: "confermata", pagata_il: new Date(), quote: { create: { capitolo_id: id.capitolo, categoria_id: id.materassi, importo_centesimi: quota } } } });
    expect(await cambia(async () => void (await dona(1000), await dona(3000)))).toEqual({ consegne_da_fare: 1 });
    expect((await righe("consegne_da_fare")).find((r) => r.titolo === `Materassi ${corsa}`)).toMatchObject({ dettaglio: "2 donazioni", importoCentesimi: 4000 });
    const senza = await bozza({ famiglia_id: id.senzaModulo });
    expect((await righe("bozze_da_approvare")).find((r) => r.id === senza)?.dettaglio).toContain("Manca il modulo di consenso");
  });

  it("il volontario non vede né il flusso né il percorso", async () => {
    await leggi("/flusso", volontario).expect(403);
    await leggi(`/richieste/${await bozza({})}/percorso`, volontario).expect(403);
    await leggi(`/richieste/${id.capitolo}/percorso`).expect(404);
  });
});
