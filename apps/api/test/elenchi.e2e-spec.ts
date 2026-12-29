import { randomBytes } from "node:crypto";
import type { Server } from "node:http";
import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import type { Ruolo } from "@prisma/client";
import request from "supertest";
import { AppModule } from "../src/app.module";
import { configuraApp } from "../src/comune/configura-app";
import { PrismaService } from "../src/comune/database/prisma.service";
import { RIGHE_PER_BLOCCO } from "../src/comune/elenchi/file-csv";
import { ServizioSessioni } from "../src/moduli/accessi/applicazione/servizio-sessioni";
import { RepositoryUtenti } from "../src/moduli/accessi/dati/repository-utenti";

// Periodo e file per Excel negli elenchi (FR-REP-01). Dati fittizi, nel 2015: lì non ci sono quelli degli altri test.
const corsa = randomBytes(4).toString("hex");
const ELENCHI = ["donazioni", "adozioni", "richieste", "interventi"] as const;

describe("elenchi per periodo e in CSV (FR-REP-01)", () => {
  let app: INestApplication;
  let http: Server;
  let prisma: PrismaService;
  let admin: string;
  let volontario: string;
  let numero = 0;
  let categoriaId: string;

  beforeAll(async () => {
    app = (await Test.createTestingModule({ imports: [AppModule] }).compile()).createNestApplication();
    configuraApp(app);
    await app.init();
    http = app.getHttpServer();
    prisma = app.get(PrismaService);
    [admin, volontario] = [await persona("amministratore"), await persona("volontario")];

    const capitolo = await prisma.capitolo.upsert({ where: { nome: "Elenchi" }, create: { nome: "Elenchi" }, update: {} });
    categoriaId = (await prisma.categoria.create({ data: { nome: `=Carrozzina ${corsa}`, tipo: "richiesta_personale", capitolo_id: capitolo.id } })).id;
    const famiglia = await prisma.famiglia.create({ data: { genitore_tutore: "Riservato", villaggio: "Lira", distretto: "Mukono" } });
    const bambino = await prisma.bambino.create({ data: { nome: "Grace", cognome: "Riservato", data_nascita: new Date("2010-05-10"), villaggio: "Lira", famiglia_id: famiglia.id } });
    const sostenitore = await prisma.sostenitore.create({ data: { nome: "Lia", cognome: corsa, email: `s.${corsa}@esempio.invalid` } });
    // Il primo e l'ultimo istante del 10 marzo 2015 in Italia (UTC+1), e quelli subito fuori.
    for (const quando of ["2015-03-09T22:59:59Z", "2015-03-09T23:00:00Z", "2015-03-10T22:59:59Z", "2015-03-10T23:00:00Z"].map((x) => new Date(x))) {
      await prisma.donazione.create({ data: { sostenitore_id: sostenitore.id, importo_centesimi: 5050, metodo: "bonifico", stato: "confermata", pagata_il: quando, quote: { create: { capitolo_id: capitolo.id, importo_centesimi: 5050 } } } });
      await prisma.richiesta.create({ data: { categoria_id: categoriaId, famiglia_id: famiglia.id, titolo: `Aiuto ${corsa}`, storia: "Prova", costo_centesimi: 20000, creato_il: quando } });
      await prisma.intervento.create({ data: { categoria_id: categoriaId, famiglia_id: famiglia.id, costo_centesimi: 20000, creato_il: quando } });
    }
    for (const [i, giorno] of ["2015-03-09", "2015-03-10", "2015-03-10", "2015-03-11"].entries()) {
      await prisma.adozione.create({ data: { sostenitore_id: sostenitore.id, bambino_id: bambino.id, importo_annuale_centesimi: 18000, inizio: new Date(giorno), stato: "chiusa", fine: new Date("2016-01-01"), motivo_chiusura: `Prova; ${i}` } });
    }
  });
  afterAll(() => app?.close());

  async function persona(ruolo: Ruolo): Promise<string> {
    const { id } = await prisma.utente.create({ data: { nome: "Prova", cognome: corsa, email: `e${++numero}.${corsa}@esempio.invalid`, email_confermata_il: new Date(), hash_password: "x", ruoli: { create: { ruolo } }, permessi: ruolo === "volontario" ? { create: [{ azione: "prepara_richieste" }, { azione: "carica_prove" }] } : undefined } });
    return `Bearer ${(await app.get(ServizioSessioni).apriPerUtente((await app.get(RepositoryUtenti).trovaPerId(id))!)).tokenAccesso}`;
  }
  const leggi = (rotta: string, chi = admin) => request(http).get(`/api/v1/${rotta}`).set("Authorization", chi);

  it.each(ELENCHI)("%s: il giorno scelto è compreso, con la mezzanotte italiana, e il file ha le stesse righe", async (elenco) => {
    const totale = async (periodo: string) => (await leggi(`${elenco}?${periodo}`).expect(200)).body.totalItems;
    expect(await totale("dal=2015-03-10&al=2015-03-10")).toBe(2);
    expect(await totale("dal=2015-03-01&al=2015-03-31")).toBe(4);
    // Senza data di inizio contano anche i dati più vecchi degli altri test: si guarda solo la differenza.
    expect((await totale("al=2015-03-10")) - (await totale("al=2015-03-08"))).toBe(3);
    const file = await leggi(`${elenco}/csv?dal=2015-03-10&al=2015-03-10`).buffer().expect(200);
    expect(file.headers["content-type"]).toContain("text/csv");
    expect(file.text.trim().split("\r\n")).toHaveLength(3);
    expect(file.text).toContain("10/03/2015");
    expect(file.text).not.toMatch(/Riservato|;=/); // niente cognomi, niente formule per Excel
  });

  it.each(ELENCHI)("%s: date sbagliate rifiutate; il file è solo per l'amministratore", async (elenco) => {
    await leggi(`${elenco}?dal=2015-13-01`).expect(400);
    await leggi(`${elenco}?dal=2015-03-11&al=2015-03-10`).expect(400);
    await leggi(`${elenco}/csv`, volontario).expect(403);
    await request(http).get(`/api/v1/${elenco}/csv`).expect(401);
  });

  // Il file si legge a blocchi: qui ne servono tre, tutti con la stessa data.
  it("un elenco lungo finisce nel file intero, senza righe saltate o doppie", async () => {
    const sostenitore = await prisma.sostenitore.create({ data: { nome: "Ada", cognome: corsa, email: `a.${corsa}@esempio.invalid` } });
    const importi = Array.from({ length: 2 * RIGHE_PER_BLOCCO + 1 }, (_, i) => 10_000 + i);
    await prisma.donazione.createMany({ data: importi.map((importo_centesimi) => ({ sostenitore_id: sostenitore.id, importo_centesimi, metodo: "bonifico" as const, stato: "confermata" as const, pagata_il: new Date("2013-04-04T10:00:00Z") })) });
    const righe = (await leggi("donazioni/csv?dal=2013-04-04&al=2013-04-04").buffer().expect(200)).text.trim().split("\r\n").slice(1).filter((r) => r.includes(corsa));
    expect(righe).toHaveLength(importi.length);
    expect(new Set(righe.map((r) => r.split(";")[3])).size).toBe(importi.length);
  });

  it("le richieste si filtrano anche per tipo di aiuto", async () => {
    expect((await leggi(`richieste?categoriaId=${categoriaId}&al=2015-03-10`).expect(200)).body.totalItems).toBe(3);
    await leggi("richieste?categoriaId=x").expect(400);
  });

  it("le donazioni si filtrano per tipo di aiuto, da qualunque parte arrivi, anche nel file", async () => {
    const capitolo_id = (await prisma.capitolo.findUniqueOrThrow({ where: { nome: "Elenchi" } })).id;
    const categoria = async (nome: string, adozione = false) => (await prisma.categoria.create({ data: { nome: `${nome} ${corsa}`, tipo: "richiesta_personale", adozione, capitolo_id } })).id;
    const [aiuto, scuola, altro] = [await categoria("Letto"), await categoria("Scuola", true), await categoria("Altro")];
    const { id: sostenitore_id } = await prisma.sostenitore.create({ data: { nome: "Ugo", cognome: corsa, email: `u.${corsa}@esempio.invalid` } });
    const famiglia = await prisma.famiglia.create({ data: { genitore_tutore: "Prova", villaggio: "Lira", distretto: "Mukono", bambini: { create: { nome: "Joy", data_nascita: new Date("2010-05-10"), villaggio: "Lira" } } }, include: { bambini: true } });
    const bambino_id = famiglia.bambini[0]!.id;
    const richiesta = async (categoria_id: string) => (await prisma.richiesta.create({ data: { categoria_id, bambino_id, titolo: "Prova", storia: "Prova", costo_centesimi: 100 } })).id;
    const annualita = async (richiesta_id: string | null) =>
      (await prisma.adozione.create({ data: { sostenitore_id, bambino_id, richiesta_id, importo_annuale_centesimi: 100, inizio: new Date("2014-01-01"), stato: "chiusa", fine: new Date("2016-01-01"), motivo_chiusura: "Prova", annualita: { create: { anno: 2014, importo_centesimi: 100 } } }, include: { annualita: true } })).annualita[0]!.id;
    const dona = async (...voci: object[]) =>
      (await prisma.donazione.create({ data: { sostenitore_id, importo_centesimi: 100, metodo: "bonifico", stato: "confermata", pagata_il: new Date("2014-06-01"), quote: { create: voci.map((v) => ({ capitolo_id, importo_centesimi: 100, ...v })) } } })).id;
    const intervento = (await prisma.intervento.create({ data: { categoria_id: aiuto, famiglia_id: famiglia.id, costo_centesimi: 100 } })).id;
    const diAiuto = [await dona({ categoria_id: aiuto }, { categoria_id: altro }), await dona({ richiesta_id: await richiesta(aiuto) }), await dona({ intervento_id: intervento })];
    const diScuola = [await dona({ annualita_adozione_id: await annualita(await richiesta(scuola)) }), await dona({ annualita_adozione_id: await annualita(null) })];
    const trova = async (id: string) => (await leggi(`donazioni?categoriaId=${id}&dal=2014-06-01&al=2014-06-01`).expect(200)).body.items.map((d: { id: string }) => d.id).sort();
    expect(await trova(aiuto)).toEqual([...diAiuto].sort());
    expect(await trova(scuola)).toEqual([...diScuola].sort());
    expect(await trova(altro)).toEqual([diAiuto[0]]);
    const file = await leggi(`donazioni/csv?categoriaId=${aiuto}&dal=2014-06-01&al=2014-06-01`).buffer().expect(200);
    expect(file.text.trim().split("\r\n")).toHaveLength(4);
    await leggi("donazioni?categoriaId=x").expect(400);
  });
});
