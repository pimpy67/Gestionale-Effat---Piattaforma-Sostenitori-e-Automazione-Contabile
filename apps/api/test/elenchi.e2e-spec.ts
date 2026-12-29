import { randomBytes } from "node:crypto";
import type { Server } from "node:http";
import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import type { Ruolo } from "@prisma/client";
import request from "supertest";
import { AppModule } from "../src/app.module";
import { configuraApp } from "../src/comune/configura-app";
import { PrismaService } from "../src/comune/database/prisma.service";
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

  it("le richieste si filtrano anche per tipo di aiuto", async () => {
    expect((await leggi(`richieste?categoriaId=${categoriaId}&al=2015-03-10`).expect(200)).body.totalItems).toBe(3);
    await leggi("richieste?categoriaId=x").expect(400);
  });
});
