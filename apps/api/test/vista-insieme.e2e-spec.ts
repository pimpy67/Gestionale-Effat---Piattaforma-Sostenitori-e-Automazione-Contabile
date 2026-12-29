import { randomBytes } from "node:crypto";
import type { Server } from "node:http";
import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import type { Prisma, Ruolo } from "@prisma/client";
import request from "supertest";
import { AppModule } from "../src/app.module";
import { configuraApp } from "../src/comune/configura-app";
import { PrismaService } from "../src/comune/database/prisma.service";
import { GIORNO } from "../src/comune/orologio/orologio";
import { ServizioSessioni } from "../src/moduli/accessi/applicazione/servizio-sessioni";
import { RepositoryUtenti } from "../src/moduli/accessi/dati/repository-utenti";
import { CAPITOLO_CASSA } from "../src/moduli/donazioni/dati/sostegno";
import { SCADENZE, VOCI as TUTTE } from "../src/moduli/vista-insieme/dati/repository-vista";

// La vista d'insieme. Richiede un PostgreSQL con le migrazioni applicate. Dati fittizi.
// Nel database ci sono anche i dati degli altri test: si guarda di quanto cambiano i numeri.
const corsa = randomBytes(4).toString("hex");

const SOLO_SCADENZE = ["impegni_in_attesa", "adozioni_da_rinnovare", "adozioni_non_rinnovate"];
const VOCI = TUTTE.filter((v) => !SOLO_SCADENZE.includes(v));

describe("vista d'insieme (AMM-07, FR-DASH-01)", () => {
  type Numero = { voce: string; numero: number; totaleCentesimi: number | null; su: number | null };
  let app: INestApplication;
  let http: Server;
  let prisma: PrismaService;
  let numero = parseInt(corsa, 16);
  let admin: string;
  let volontario: string;
  let sostenitore: string;

  beforeAll(async () => {
    app = (await Test.createTestingModule({ imports: [AppModule] }).compile()).createNestApplication();
    configuraApp(app);
    await app.init();
    http = app.getHttpServer();
    prisma = app.get(PrismaService);
    [admin, volontario, sostenitore] = [await persona("amministratore"), await persona("volontario"), await persona("sostenitore")];
  });
  afterAll(() => app?.close());

  async function persona(ruolo: Ruolo): Promise<string> {
    const { id } = await prisma.utente.create({ data: { nome: "Prova", cognome: corsa, email: `p${++numero}@esempio.invalid`, email_confermata_il: new Date(), hash_password: "x", ruoli: { create: { ruolo } } } });
    return `Bearer ${(await app.get(ServizioSessioni).apriPerUtente((await app.get(RepositoryUtenti).trovaPerId(id))!)).tokenAccesso}`;
  }
  const leggi = (rotta = "", chi = admin) => request(http).get(`/api/v1/vista-insieme${rotta}`).set("Authorization", chi);
  const numeri = async (periodo = ""): Promise<Record<string, Numero>> => Object.fromEntries((await leggi(periodo).expect(200)).body.numeri.map((n: Numero) => [n.voce, n]));
  const capitolo = async (nome: string) => (await prisma.capitolo.upsert({ where: { nome }, create: { nome }, update: {} })).id;
  const donazione = async (dati: Partial<Prisma.DonazioneUncheckedCreateInput>, quota = 5000, nomeCapitolo = CAPITOLO_CASSA) => {
    const { id } = await prisma.sostenitore.create({ data: { nome: "=Lia", cognome: corsa, email: `s${++numero}@esempio.invalid` } });
    return prisma.donazione.create({ data: { sostenitore_id: id, importo_centesimi: 5000, metodo: "bonifico", stato: "confermata", pagata_il: new Date(), ...dati, quote: { create: { capitolo_id: await capitolo(nomeCapitolo), importo_centesimi: quota } } } });
  };

  it("ogni numero coincide con il suo elenco e con il file CSV (NFR-17, AC-05)", async () => {
    await donazione({});
    const tutti = await numeri();
    expect(Object.keys(tutti).sort()).toEqual([...VOCI].sort());
    for (const voce of VOCI) {
      const { body } = await leggi(`/${voce}?pageSize=1`).expect(200);
      expect([voce, body.totalItems]).toEqual([voce, tutti[voce]!.numero]);
      expect(body.items).toHaveLength(Math.min(1, body.totalItems));
      const csv = await leggi(`/${voce}/csv`).buffer().expect(200);
      expect(csv.headers["content-type"]).toContain("text/csv");
      if (!/"/.test(csv.text)) expect([voce, csv.text.trim().split("\r\n").length - 1]).toEqual([voce, body.totalItems]);
    }
    expect((await leggi("/donazioni_confermate/csv").buffer()).text).toContain(`'=Lia ${corsa}`); // Excel non la esegue
  });

  it("donazioni del periodo: dichiarate e confermate separate, con la mezzanotte italiana (AC-01, NFR-18)", async () => {
    const anno = "?dal=2019-01-01&al=2019-12-31";
    const prima = await numeri(anno);
    await donazione({ pagata_il: new Date("2018-12-31T23:30:00Z") }); // in Italia è già il 2019
    await donazione({ pagata_il: new Date("2019-12-31T23:30:00Z") }); // in Italia è il 2020
    await donazione({ pagata_il: new Date("2019-06-01T10:00:00Z"), stato: "dichiarata" }, 5000, `Vista ${corsa}`);
    await donazione({ pagata_il: new Date("2019-06-01T10:00:00Z"), stato: "annullata", motivo_annullamento: "Prova" });
    await donazione({ pagata_il: new Date("2019-06-01T10:00:00Z"), stato: "impegno" });
    const dopo = await numeri(anno);
    const differenza = (voce: string) => [dopo[voce]!.numero - prima[voce]!.numero, dopo[voce]!.totaleCentesimi! - prima[voce]!.totaleCentesimi!];
    expect(differenza("donazioni_confermate")).toEqual([1, 5000]);
    expect(differenza("donazioni_dichiarate")).toEqual([1, 5000]);
    expect(differenza("cassa_sostegno")).toEqual([1, 5000]);
    expect(dopo.senza_codice_fiscale!.numero - prima.senza_codice_fiscale!.numero).toBe(3);
  });

  it("una donazione le cui voci non fanno il totale compare come anomalia (AC-04)", async () => {
    const prima = (await numeri()).donazioni_da_quadrare!.numero;
    await donazione({}, 4000);
    expect((await numeri()).donazioni_da_quadrare!.numero).toBe(prima + 1);
  });

  it("bambini, famiglie, aiuti e richieste ferme da più di 30 giorni (AMM-01 AC-05)", async () => {
    const prima = await numeri();
    const n = ++numero;
    const famiglia = await prisma.famiglia.create({ data: { codice: `FAM-${n}`, genitore_tutore: "Prova", villaggio: "V", distretto: "Lira" } });
    const b = await prisma.bambino.create({ data: { codice: `BAM-${n}`, nome: "Grace", data_nascita: new Date("2018-05-09"), famiglia_id: famiglia.id, villaggio: "V" } });
    const c = await prisma.categoria.create({ data: { nome: `Vista ${n}`, tipo: "richiesta_personale", capitolo_id: await capitolo(`Vista ${corsa}`) } });
    const { id } = await prisma.intervento.create({ data: { categoria_id: c.id, bambino_id: b.id, costo_centesimi: 100, prove: { create: { nome: "Foto" } } } });
    const richiesta = (giorni: number) => prisma.richiesta.create({ data: { categoria_id: c.id, bambino_id: b.id, titolo: `Ferma ${corsa}`, storia: "x", costo_centesimi: 100, stato: "aperta", approvata_il: new Date(Date.now() - giorni * GIORNO) } });
    await richiesta(31);
    await richiesta(29);
    const dopo = await numeri();
    const cresciuti = VOCI.filter((v) => dopo[v]!.numero === prima[v]!.numero + 1);
    expect(cresciuti.sort()).toEqual(["bambini_senza_sostenitore", "famiglie_senza_modulo", "interventi_pagato", "prove_mancanti", "richieste_senza_sostenitori"]);

    const { body } = await leggi(`/interventi_pagato?categoriaId=${c.id}`).expect(200);
    expect(body.items).toEqual([expect.objectContaining({ tipo: "intervento", id, titolo: `Vista ${n}`, dettaglio: `Grace BAM-${n} · Mancano: Foto` })]);
    const perTipo = (await leggi().expect(200)).body.interventiPerTipo.find((t: { categoriaId: string }) => t.categoriaId === c.id);
    expect(perTipo.stati.map((s: { numero: number }) => s.numero)).toEqual([1, 0, 0, 0]);
  });

  it("un ospite che chiede il link due volte conta uno, e si vede quando diventa sostenitore", async () => {
    const prima = await numeri();
    const email = `o${++numero}@esempio.invalid`;
    const ospite = (utente_id?: string) => prisma.ospite.create({ data: { email, informativa_versione: "1", informativa_letta_il: new Date(), scade_il: new Date(), utente_id } });
    await ospite();
    await ospite();
    let dopo = await numeri();
    expect([dopo.ospiti!.numero - prima.ospiti!.numero, dopo.ospiti_sostenitori!.su! - prima.ospiti_sostenitori!.su!]).toEqual([1, 1]);
    const u = await prisma.utente.create({ data: { nome: "Ex", cognome: "Ospite", email, hash_password: "x", ruoli: { create: { ruolo: "sostenitore" } } } });
    await ospite(u.id);
    dopo = await numeri();
    expect(dopo.ospiti_sostenitori!.numero - prima.ospiti_sostenitori!.numero).toBe(1);
    expect(dopo.ospiti!.numero).toBe(prima.ospiti!.numero); // non è più un ospite
  });

  it("il volontario vede solo i numeri operativi, senza importi; il sostenitore niente (AC-06)", async () => {
    const { body } = await leggi("", volontario).expect(200);
    expect(body.numeri.map((n: Numero) => n.voce).sort()).toEqual(VOCI.filter((v) => /^(interventi_|prove_|bambini_|famiglie_)/.test(v)).sort());
    expect(body.numeri.every((n: Numero) => n.totaleCentesimi === null)).toBe(true);
    await leggi("/bambini_con_sostenitore", volontario).expect(403);
    await leggi("/bambini_con_sostenitore/csv", volontario).expect(403);
    await leggi("", sostenitore).expect(403);
    await request(http).get("/api/v1/vista-insieme").expect(401);
  });

  it("scadenze: estratto conto, impegni e adozioni, con gli stessi numeri degli elenchi (AMM-05 AC-09, AMM-03 AC-06)", async () => {
    const scadenze = async () => (await request(http).get("/api/v1/scadenze").set("Authorization", admin).expect(200)).body;
    const conta = (s: { scadenze: Numero[] }) => Object.fromEntries(s.scadenze.map((x) => [x.voce, x.numero]));
    const prima = await scadenze();
    expect(prima.scadenze.map((s: Numero) => s.voce)).toEqual([...SCADENZE]);
    expect(prima.estratto.importato).toBe(false);

    const impegno = await donazione({ stato: "impegno", creato_il: new Date("2001-01-01T10:00:00Z") });
    const n = ++numero;
    const famiglia = await prisma.famiglia.create({ data: { codice: `FAM-${n}`, genitore_tutore: "Prova", villaggio: "V", distretto: "Lira" } });
    const b = await prisma.bambino.create({ data: { codice: `BAM-${n}`, nome: "Grace", data_nascita: new Date("2018-05-09"), famiglia_id: famiglia.id, villaggio: "V" } });
    const adozione = await prisma.adozione.create({ data: { sostenitore_id: impegno.sostenitore_id, bambino_id: b.id, importo_annuale_centesimi: 18000, inizio: new Date("2001-03-01"), annualita: { create: [{ anno: 2001, importo_centesimi: 18000, stato: "non_rinnovata" }, { anno: 2002, importo_centesimi: 18000 }] } } });
    const estratto = await prisma.estrattoConto.create({ data: { nome_file: "prova.csv", impronta_file: corsa, periodo_dal: new Date("2001-01-01"), periodo_al: new Date("2999-01-31") } });
    const dopo = await scadenze();
    await prisma.estrattoConto.delete({ where: { id: estratto.id } });
    expect(dopo.estratto).toMatchObject({ importato: true, inRitardo: false });
    for (const voce of SOLO_SCADENZE) {
      expect([voce, conta(dopo)[voce]]).toEqual([voce, conta(prima)[voce] + 1]);
      expect((await leggi(`/${voce}`).expect(200)).body.totalItems).toBe(conta(dopo)[voce]);
    }
    expect(dopo.scadenze[0].prima).toBe("2001-01-31T10:00:00.000Z"); // decade dopo 30 giorni
    expect((await leggi("/adozioni_non_rinnovate")).body.items[0]).toMatchObject({ id: `BAM-${n}`, dettaglio: `BAM-${n} · =Lia ${corsa} · anno 2001` });

    // Chiusa l'adozione, non è più una scadenza.
    await prisma.adozione.update({ where: { id: adozione.id }, data: { stato: "chiusa", fine: new Date(), motivo_chiusura: "mancato rinnovo" } });
    expect(conta(await scadenze()).adozioni_non_rinnovate).toBe(conta(prima).adozioni_non_rinnovate);
    await request(http).get("/api/v1/scadenze").set("Authorization", volontario).expect(403);
  });

  it("ricerca una persona per nome, email, codice fiscale o IBAN, e un beneficiario per nome o codice (FR-REP-02)", async () => {
    const cerca = async (testo: string) => (await request(http).get("/api/v1/ricerca").query({ testo }).set("Authorization", admin).expect(200)).body.map((x: { id: string }) => x.id);
    const n = ++numero;
    const email = `cerca${n}@esempio.invalid`;
    const u = await prisma.utente.create({ data: { nome: "Teresa", cognome: `Q${corsa}`, email, hash_password: "x", ruoli: { create: { ruolo: "sostenitore" } } } });
    const cf = `TST${n}`;
    const s = await prisma.sostenitore.create({ data: { utente_id: u.id, nome: "Teresa", cognome: `Q${corsa}`, email, codice_fiscale: cf, iban: { create: { iban: `IT60X${n}` } } } });
    const famiglia = await prisma.famiglia.create({ data: { codice: `FAM-${n}`, genitore_tutore: `Akello ${corsa}`, villaggio: "V", distretto: "Lira" } });
    const b = await prisma.bambino.create({ data: { codice: `BAM-${n}`, nome: `Okello${corsa}`, data_nascita: new Date("2018-05-09"), famiglia_id: famiglia.id, villaggio: "V" } });
    for (const testo of [`teresa q${corsa}`, email.toUpperCase(), cf.toLowerCase(), `IT60 X${String(n).slice(0, 4)} ${String(n).slice(4)}`]) expect([testo, await cerca(testo)]).toEqual([testo, [s.id]]);
    expect(await cerca(`okello${corsa}`)).toEqual([b.codice]);
    expect(await cerca(`bam-${n}`)).toEqual([b.codice]);
    expect(await cerca(`akello ${corsa}`)).toEqual([famiglia.id]);
    expect(await cerca("%%%")).toEqual([]);
    await request(http).get("/api/v1/ricerca?testo=a").set("Authorization", admin).expect(400);
    for (const chi of [volontario, sostenitore]) {
      await request(http).get("/api/v1/ricerca?testo=teresa").set("Authorization", chi).expect(403);
      await request(http).get(`/api/v1/persone/${s.id}`).set("Authorization", chi).expect(403);
    }

    // La situazione completa, uguale con l'id del sostenitore e con quello dell'account.
    const cat = await prisma.categoria.create({ data: { nome: `Ric ${n}`, tipo: "richiesta_personale", capitolo_id: await capitolo(`Vista ${corsa}`) } });
    const intervento = await prisma.intervento.create({ data: { categoria_id: cat.id, bambino_id: b.id, costo_centesimi: 100 } });
    const quota = { capitolo_id: cat.capitolo_id, categoria_id: cat.id, importo_centesimi: 100 };
    const d = await prisma.donazione.create({ data: { sostenitore_id: s.id, importo_centesimi: 100, metodo: "carta", stato: "confermata", pagata_il: new Date(), quote: { create: { ...quota, intervento_id: intervento.id } } }, include: { quote: true } });
    await prisma.donazione.create({ data: { sostenitore_id: s.id, importo_centesimi: 100, metodo: "bonifico", stato: "impegno", pagata_il: new Date(0), quote: { create: quota } } });
    await prisma.creditoSolidale.create({ data: { donazione_id: d.id, quota_donazione_id: d.quote[0]!.id, categoria_id: cat.id, importo_centesimi: 100, scade_il: new Date() } });
    await prisma.adozione.create({ data: { sostenitore_id: s.id, bambino_id: b.id, importo_annuale_centesimi: 18000, inizio: new Date("2026-03-01"), annualita: { create: { anno: 2026, importo_centesimi: 18000, stato: "pagata" } } } });
    await prisma.emailInviata.createMany({ data: [{ utente_id: u.id, indirizzo: email, modello: "conferma-email" }, { sostenitore_id: s.id, indirizzo: email, modello: "conferma-donazione" }] });
    const { body } = await request(http).get(`/api/v1/persone/${s.id}`).set("Authorization", admin).expect(200);
    expect(body).toMatchObject({ nome: `Teresa Q${corsa}`, email, codiceFiscale: cf, iban: [`IT60X${n}`], utenteId: u.id, ruoli: ["sostenitore"], totaleDonazioni: 2, totaleInterventi: 1, totaleComunicazioni: 2 });
    expect(body.donazioni.map((x: { stato: string }) => x.stato)).toEqual(["confermata", "impegno"]);
    expect(body.adozioni).toEqual([expect.objectContaining({ codiceBambino: b.codice, annualita: [{ anno: 2026, stato: "pagata" }] })]);
    expect(body.interventi).toEqual([{ id: intervento.id, titolo: `Ric ${n}`, beneficiario: `Okello${corsa} · ${b.codice}`, stato: "pagato" }]);
    expect(body.crediti).toHaveLength(1);
    expect((await request(http).get(`/api/v1/persone/${u.id}`).set("Authorization", admin).expect(200)).body).toEqual(body);
    await request(http).get(`/api/v1/persone/${b.id}`).set("Authorization", admin).expect(404);

    // Chi ha solo l'account si apre lo stesso.
    const solo = await prisma.utente.create({ data: { nome: "Solo", cognome: `Account${corsa}`, email: `solo${n}@esempio.invalid`, hash_password: "x" } });
    expect(await cerca(`account${corsa}`)).toEqual([solo.id]);
    expect((await request(http).get(`/api/v1/persone/${solo.id}`).set("Authorization", admin).expect(200)).body).toMatchObject({ nome: `Solo Account${corsa}`, donazioni: [], iban: [] });
  });

  it("date e voci sbagliate", async () => {
    await leggi("?dal=2026-02-30").expect(400);
    await leggi("?dal=2026-12-31&al=2026-01-01").expect(400);
    await leggi("/toString").expect(404);
  });
});
