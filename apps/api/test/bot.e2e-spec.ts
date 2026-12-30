import { randomBytes } from "node:crypto";
import { mkdtemp, readdir, rm } from "node:fs/promises";
import type { Server } from "node:http";
import os from "node:os";
import path from "node:path";
import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import type { Prisma, Ruolo } from "@prisma/client";
import request from "supertest";
import { AppModule } from "../src/app.module";
import { configuraApp } from "../src/comune/configura-app";
import { PrismaService } from "../src/comune/database/prisma.service";
import { ServizioSessioni } from "../src/moduli/accessi/applicazione/servizio-sessioni";
import { RepositoryUtenti } from "../src/moduli/accessi/dati/repository-utenti";
import { NOTA_SENZA_CONSENSO } from "../src/moduli/bot/dominio/invii";
import { InvioEmail } from "../src/moduli/notifiche/applicazione/invio-email";

// Le API del bot, con un bot finto. Richiede un PostgreSQL con le migrazioni applicate. Dati fittizi.
class PostinoFinto extends InvioEmail {
  async invia(): Promise<void> {}
}
const corsa = randomBytes(4).toString("hex");
const PNG = Buffer.from("89504e470d0a1a0a0000000d49484452", "hex");
const PDF = Buffer.from("%PDF-1.4 prova");

describe("collegamento con il bot (VOL-04, FR-BOT-01…06)", () => {
  type Persona = { id: string; bearer: string };
  let app: INestApplication;
  let http: Server;
  let prisma: PrismaService;
  let cartella: string;
  let numero = parseInt(corsa, 16);
  let capitolo: string;
  let admin: Persona;
  let tokenBot: string;
  let vera: Persona & { telegram: string }; // tutti i permessi
  let pia: Persona & { telegram: string }; // solo le prove

  beforeAll(async () => {
    cartella = await mkdtemp(path.join(os.tmpdir(), "effata-bot-"));
    process.env.CARTELLA_FILE = cartella;
    const modulo = await Test.createTestingModule({ imports: [AppModule] }).overrideProvider(InvioEmail).useValue(new PostinoFinto()).compile();
    app = modulo.createNestApplication();
    configuraApp(app);
    await app.init();
    http = app.getHttpServer();
    prisma = app.get(PrismaService);
    capitolo = (await prisma.capitolo.create({ data: { nome: `Bot ${corsa}` } })).id;
    admin = await persona("Anna", ["amministratore"]);
    tokenBot = (await chiama("post", "impostazioni/bot/token", admin).expect(201)).body.token;
    vera = await collegata("Vera", ["prepara_richieste", "carica_prove", "aggiorna_schede"]);
    pia = await collegata("Pia", ["carica_prove"]);
  });
  afterAll(async () => {
    await app?.close();
    await rm(cartella, { recursive: true, force: true });
  });

  async function persona(nome: string, ruoli: Ruolo[] = ["volontario"], permessi: string[] = []): Promise<Persona> {
    const { id } = await prisma.utente.create({ data: { nome, cognome: "Rossi", email: `${nome.toLowerCase()}.${++numero}@esempio.invalid`, email_confermata_il: new Date(), hash_password: "x", ruoli: { create: ruoli.map((ruolo) => ({ ruolo })) }, permessi: { create: permessi.map((azione) => ({ azione })) } } });
    const { tokenAccesso } = await app.get(ServizioSessioni).apriPerUtente((await app.get(RepositoryUtenti).trovaPerId(id))!);
    return { id, bearer: `Bearer ${tokenAccesso}` };
  }
  async function collegata(nome: string, permessi: string[]) {
    const chi = await persona(nome, ["volontario"], permessi);
    const telegram = String(++numero);
    await prisma.utente.update({ where: { id: chi.id }, data: { telegram_id: telegram } });
    return { ...chi, telegram };
  }
  const chiama = (metodo: "get" | "post" | "delete", rotta: string, chi: Persona) => request(http)[metodo](`/api/v1/${rotta}`).set("Authorization", chi.bearer);
  const bot = (metodo: "get" | "post", rotta: string, telegram?: string, token = tokenBot) => {
    const r = request(http)[metodo](`/api/v1/bot/${rotta}`).set("Authorization", `Bearer ${token}`);
    return telegram ? r.set("X-Telegram-Id", telegram) : r;
  };
  const TUTTI = { consenso_padrino: true, consenso_pubblicazione: true, consenso_salute: true };
  async function bambino(consensi: Partial<typeof TUTTI> = TUTTI) {
    const n = ++numero;
    const f = await prisma.famiglia.create({ data: { codice: `FAM-${n}`, genitore_tutore: "Mary Segreto", villaggio: `Villaggio${n}`, distretto: "Lira", moduli_consenso: { create: { firmato_il: new Date("2026-01-01"), raccolto_da: "Prova", percorso_file: "x.pdf", ...consensi } } } });
    const b = await prisma.bambino.create({ data: { codice: `BAM-${n}`, nome: `Grace${n}`, cognome: "Segreto", data_nascita: new Date("2018-05-09"), famiglia_id: f.id, villaggio: f.villaggio } });
    return { id: b.id, codice: b.codice!, nome: b.nome, villaggio: b.villaggio, famigliaId: f.id, famiglia: f.codice! };
  }
  const categoria = (dati: Partial<Prisma.CategoriaUncheckedCreateInput> = {}) => prisma.categoria.create({ data: { nome: `Aiuto ${++numero}`, tipo: "richiesta_personale", capitolo_id: capitolo, costo_listino_centesimi: 18000, ...dati }, include: { voci_checklist: true } });
  const aiuto = async (chi: Prisma.InterventoUncheckedCreateInput | object, prove = ["Foto della consegna"]) => prisma.intervento.create({ data: { categoria_id: (await categoria()).id, costo_centesimi: 5000, ...chi, prove: { create: prove.map((nome, ordine) => ({ nome, ordine })) } }, include: { prove: { orderBy: { ordine: "asc" } } } });
  async function sostenitore() {
    const chi = await persona("Lia", ["sostenitore"]);
    const { id } = await prisma.sostenitore.create({ data: { utente_id: chi.id, nome: "Lia", cognome: "Rossi", tipo: "persona" } });
    return { ...chi, sostenitoreId: id };
  }
  const adotta = async (bambino_id: string) => {
    const lia = await sostenitore();
    await prisma.adozione.create({ data: { bambino_id, sostenitore_id: lia.sostenitoreId, inizio: new Date("2026-01-01"), stato: "attiva", importo_annuale_centesimi: 18000 } });
    return lia;
  };
  const chiave = () => `prova-${corsa}-${++numero}`;
  const invia = (dati: object, file: Buffer[] = [], telegram = vera.telegram) => {
    const r = bot("post", "invii", telegram).field("dati", JSON.stringify(dati));
    file.forEach((f, i) => r.attach("file", f, `${i}.png`));
    return r;
  };
  const foto = (visibilita = "riservata", testo?: string) => ({ visibilita, testo });
  const quantiFile = async () => (await readdir(cartella, { recursive: true })).filter((f) => /\.\w+$/.test(f)).length;

  it("il volontario si collega con il codice, una volta sola (AC-01)", async () => {
    const ugo = await persona("Ugo", ["volontario"], ["carica_prove"]);
    const telegramId = String(++numero);
    const { codice } = (await chiama("post", "me/telegram", ugo).expect(201)).body;
    const collega = (c: string, t = telegramId) => bot("post", "collegamenti").send({ codice: c, telegramId: t });
    await collega("SBAGLIATO").expect(422);
    expect((await collega(` ${codice.slice(0, 4).toLowerCase()}-${codice.slice(4)}`).expect(201)).body).toEqual({ nome: "Ugo", amministratore: false, permessi: ["carica_prove"] });
    await collega(codice).expect(422); // già usato
    expect((await chiama("get", "me", ugo).expect(200)).body.telegramCollegato).toBe(true);
    // Un codice scaduto, e un account Telegram già di un'altra persona.
    const eva = await persona("Eva");
    const nuovo = async () => (await chiama("post", "me/telegram", eva).expect(201)).body.codice;
    const scaduto = await nuovo();
    await prisma.tokenMonouso.updateMany({ where: { utente_id: eva.id }, data: { scade_il: new Date(Date.now() - 1000) } });
    await collega(scaduto, "999").expect(422);
    await collega(await nuovo()).expect(409);
    await chiama("post", "me/telegram", await persona("Lea", ["sostenitore"])).expect(403);
  });

  it("scollegato o disattivato non può fare nulla, da subito (AC-02)", async () => {
    const [ugo, eva, ivo] = [await collegata("Ugo", ["carica_prove"]), await collegata("Eva", []), await collegata("Ivo", [])];
    const permessi = (t: string) => bot("get", `volontari/${t}/permessi`);
    await permessi(ugo.telegram).expect(200);
    await chiama("delete", "me/telegram", ugo).expect(204);
    await chiama("delete", "me/telegram", ugo).expect(404);
    await chiama("delete", `utenti/${eva.id}/telegram`, ugo).expect(403);
    await chiama("delete", `utenti/${eva.id}/telegram`, admin).expect(204);
    await prisma.utente.update({ where: { id: ivo.id }, data: { stato: "disattivato" } });
    for (const t of [ugo.telegram, eva.telegram, ivo.telegram, "1"]) {
      expect((await permessi(t).expect(403)).body.detail).toContain("amministratore");
      await bot("get", "categorie", t).expect(403);
      await invia({ chiave: chiave() }, [], t).expect(403);
    }
    await bot("get", "categorie").expect(403); // manca l'intestazione
  });

  it("senza il token del bot non risponde nessuna rotta; rigenerarlo ferma quello di prima (NFR-07)", async () => {
    const rotte = ["categorie", "beneficiari?nome=grace&tipo=aggiornamento", "beneficiari/BAM-1/consenso", "interventi?beneficiario=BAM-1", `volontari/${vera.telegram}/permessi`];
    const nega = async (token: string) => {
      for (const r of rotte) await bot("get", r, vera.telegram, token).expect(401);
      await bot("post", "invii", vera.telegram, token).expect(401);
      await bot("post", "collegamenti", undefined, token).send({ codice: "X", telegramId: "1" }).expect(401);
    };
    await nega("sbagliato");
    await nega(admin.bearer.slice(7)); // la sessione di un utente non è il token del bot
    await chiama("get", "utenti", { id: "", bearer: `Bearer ${tokenBot}` }).expect(401); // e il token del bot non apre il resto
    for (const m of ["get", "post"] as const) await chiama(m, m === "get" ? "impostazioni/bot" : "impostazioni/bot/token", vera).expect(403);
    const vecchio = tokenBot;
    tokenBot = (await chiama("post", "impostazioni/bot/token", admin).expect(201)).body.token;
    await nega(vecchio);
    await bot("get", "categorie", vera.telegram).expect(200);
    expect((await chiama("get", "impostazioni/bot", admin).expect(200)).body.creatoIl).toEqual(expect.any(String));
    expect(JSON.stringify(await prisma.impostazione.findMany())).not.toContain(tokenBot);
  });

  it("categorie con prezzo e checklist (FR-BOT-03)", async () => {
    const c = await categoria({ tipo: "voce_fissa", in_vetrina: false, costo_listino_centesimi: 2000, voci_checklist: { create: [{ nome: "Foto", ordine: 1 }] } });
    const { body } = await bot("get", "categorie", pia.telegram).expect(200);
    expect(body.find((v: { id: string }) => v.id === c.id)).toEqual({ id: c.id, nome: c.nome, tipo: "voce_fissa", gruppo: null, adozione: false, costoCentesimi: 2000, perNuoveRichieste: false, donazioniInAttesa: 0, checklist: [{ id: c.voci_checklist[0]!.id, nome: "Foto" }] });
  });

  it("propone solo i beneficiari che hanno senso per quel tipo, senza dati riservati (FR-BOT-05)", async () => {
    const [libero, adottato, aperta, aiutato] = [await bambino(), await bambino(), await bambino(), await bambino()];
    await adotta(adottato.id);
    await prisma.richiesta.create({ data: { codice: `RIC-${++numero}`, categoria_id: (await categoria()).id, bambino_id: aperta.id, titolo: "x", storia: "x", costo_centesimi: 1, stato: "aperta" } });
    await aiuto({ bambino_id: aiutato.id });
    await aiuto({ famiglia_id: libero.famigliaId });
    const cerca = async (nome: string, tipo: string, tutti = false, chi = vera) => (await bot("get", `beneficiari?nome=${nome}&tipo=${tipo}&tutti=${tutti}`, chi.telegram).expect(200)).body as { codice: string; foto: string | null }[];
    const codici = async (...p: Parameters<typeof cerca>) => (await cerca(...p)).map((c) => c.codice);
    const trovati = async (tipo: string) => (await Promise.all([libero, adottato, aperta, aiutato].map((b) => codici(b.villaggio, tipo)))).flat();
    expect(await trovati("richiesta_aiuto")).toEqual([libero.codice, aiutato.codice]);
    expect(await trovati("aggiornamento")).toEqual([adottato.codice]);
    expect(await trovati("aiuto_consegnato")).toEqual([libero.famiglia, aiutato.codice]);
    expect(await codici(adottato.nome, "aiuto_consegnato", true)).toEqual([adottato.codice, adottato.famiglia]);
    expect(await cerca("Segreto", "aiuto_consegnato", true)).toEqual([]);

    // La foto è quella pubblica, con un link che scade; chi carica solo le prove non la vede.
    await prisma.contenuto.create({ data: { bambino_id: aiutato.id, tipo: "foto", visibilita: "riservata", percorso_file: "foto/x.png", autore_id: vera.id } });
    expect((await cerca(aiutato.codice, "aiuto_consegnato"))[0]!.foto).toBeNull();
    await prisma.contenuto.create({ data: { bambino_id: aiutato.id, tipo: "foto", visibilita: "pubblica", percorso_file: "foto/y.png", autore_id: vera.id } });
    const [visto] = await cerca(aiutato.codice, "aiuto_consegnato");
    expect(visto).toMatchObject({ tipo: "bambino", nome: aiutato.nome, eta: expect.any(Number), villaggio: aiutato.villaggio, foto: expect.stringContaining("firma=") });
    // Solo questi campi: niente cognome, genitore o data di nascita.
    expect(Object.keys(visto!).sort()).toEqual(["codice", "eta", "foto", "nome", "tipo", "villaggio"]);
    expect(JSON.stringify(visto)).not.toMatch(/Segreto|2018-05/);
    expect((await cerca(aiutato.codice, "aiuto_consegnato", false, pia))[0]!.foto).toBeNull();
    await bot("get", "beneficiari?nome=grace&tipo=aggiornamento", pia.telegram).expect(403);
    await bot("get", "beneficiari?nome=grace&tipo=altro", vera.telegram).expect(400);
  });

  it("consensi della famiglia, dal codice del bambino o della famiglia", async () => {
    const b = await bambino({ consenso_padrino: true });
    for (const codice of [b.codice, b.famiglia]) expect((await bot("get", `beneficiari/${codice}/consenso`, pia.telegram).expect(200)).body).toEqual({ padrino: true, pubblicazione: false, salute: false });
    await bot("get", "beneficiari/BAM-0/consenso", pia.telegram).expect(404);
  });

  it("aiuto consegnato: le foto completano la prova e chi ha donato le vede (VOL-01 AC-01 e AC-02)", async () => {
    const b = await bambino();
    const { id, prove, categoria_id } = await aiuto({ bambino_id: b.id }, ["Foto della consegna", "Fattura"]);
    const lia = await sostenitore();
    await prisma.donazione.create({ data: { sostenitore_id: lia.sostenitoreId, importo_centesimi: 5000, metodo: "bonifico", stato: "confermata", pagata_il: new Date(), quote: { create: [{ capitolo_id: capitolo, categoria_id, intervento_id: id, importo_centesimi: 5000 }] } } });
    const elenco = async () => (await bot("get", `interventi?beneficiario=${b.codice}`, pia.telegram).expect(200)).body;
    expect(await elenco()).toMatchObject([{ id, prove: [{ nome: "Foto della consegna", completata: false }, { nome: "Fattura", completata: false }] }]);

    const dati = { tipo: "aiuto_consegnato", beneficiario: b.codice, interventoId: id };
    const senzaProva = await invia({ ...dati, chiave: chiave(), file: [foto()] }, [PNG], pia.telegram).expect(422);
    expect(senzaProva.body.detail).toContain("Foto della consegna, Fattura");
    const { body } = await invia({ ...dati, chiave: chiave(), provaId: prove[0]!.id, salute: false, file: [foto("pubblica", "Il sorriso di Grace"), foto()] }, [PNG, PNG], pia.telegram).expect(201);
    expect(body).toEqual({ id: expect.any(String), ripetuto: false, avviso: null });
    expect(await elenco()).toMatchObject([{ stato: "in_corso", prove: [{ completata: true }, { completata: false }] }]);
    await invia({ ...dati, chiave: chiave(), provaId: prove[1]!.id, file: [foto()] }, [PDF], pia.telegram).expect(201);
    expect(await elenco()).toEqual([]);

    const { body: mio } = await chiama("get", `me/interventi/${id}`, lia).expect(200);
    expect(mio).toMatchObject({ stato: "rendicontato", prove: [{ file: [{ testo: "Il sorriso di Grace" }, { testo: null }] }, { file: [{ tipo: "documento" }] }] });
    const { url } = (await chiama("get", `media/${mio.prove[0].file[0].id}`, lia).expect(200)).body;
    await request(http).get(url).expect(200);
    const salvate = await prisma.contenuto.findMany({ where: { invio_bot_id: body.id }, orderBy: { creato_il: "asc" } });
    expect(salvate.map((c) => [c.visibilita, c.autore_id])).toEqual([["pubblica", pia.id], ["riservata", pia.id]]);
    // L'aiuto di un'altra persona non si può rendicontare con questo codice.
    const altro = await aiuto({ bambino_id: (await bambino()).id });
    await invia({ ...dati, chiave: chiave(), interventoId: altro.id, file: [foto()] }, [PNG], pia.telegram).expect(422);
  });

  it("consegna di una voce fissa: serve la famiglia, e o si salva tutto o niente (VOL-01 AC-04)", async () => {
    const [b, lia] = [await bambino(), await sostenitore()];
    const materassi = await categoria({ tipo: "voce_fissa", voci_checklist: { create: [{ nome: "Foto", ordine: 1 }, { nome: "Fattura", ordine: 2 }] } });
    const dati = { tipo: "aiuto_consegnato", beneficiario: b.famiglia, categoriaId: materassi.id, file: [foto()] };
    await invia({ ...dati, chiave: chiave() }, [PNG]).expect(422); // nessuna donazione in attesa
    await prisma.donazione.create({ data: { sostenitore_id: lia.sostenitoreId, importo_centesimi: 2000, metodo: "bonifico", stato: "dichiarata", pagata_il: new Date(), quote: { create: [{ capitolo_id: capitolo, categoria_id: materassi.id, importo_centesimi: 2000 }] } } });
    await invia({ ...dati, chiave: chiave(), beneficiario: b.codice }, [PNG]).expect(422);
    await invia({ ...dati, chiave: chiave() }, [PNG]).expect(422); // manca quale prova: la consegna non resta a metà
    expect(await prisma.intervento.count({ where: { categoria_id: materassi.id } })).toBe(0);
    const voceChecklistId = materassi.voci_checklist.find((v) => v.nome === "Foto")!.id;
    await invia({ ...dati, chiave: chiave(), voceChecklistId }, [PNG]).expect(201);
    expect((await chiama("get", "me/sostegni", lia).expect(200)).body).toMatchObject({ inAttesa: [], interventi: [{ stato: "realizzato" }] });
  });

  it("richiesta di aiuto: una bozza con le foto pubbliche già in vetrina, in ordine (AMM-01)", async () => {
    const [b, c] = [await bambino(), await categoria()];
    const dati = { tipo: "richiesta_aiuto", beneficiario: b.codice, categoriaId: c.id, storia: "Vuole andare a scuola.", file: [foto("pubblica"), foto("pubblica"), foto()] };
    const { body } = await invia({ ...dati, chiave: chiave() }, [PNG, PNG, PNG]).expect(201);
    const bozza = await prisma.richiesta.findFirstOrThrow({ where: { bambino_id: b.id }, include: { foto: { orderBy: { ordine: "asc" } } } });
    expect(bozza).toMatchObject({ stato: "bozza", codice: null, titolo: `${c.nome} per ${b.nome}`, storia: "Vuole andare a scuola.", costo_centesimi: 18000 });
    const salvate = await prisma.contenuto.findMany({ where: { invio_bot_id: body.id }, orderBy: { creato_il: "asc" } });
    expect(bozza.foto.map((f) => f.contenuto_id)).toEqual(salvate.slice(0, 2).map((s) => s.id));
    expect((await chiama("get", `richieste/${bozza.id}/foto`, vera).expect(200)).body.foto).toHaveLength(2);

    // Senza consenso alla pubblicazione le foto restano riservate e la vetrina è senza foto (FR-CON-01).
    const chiusa = await bambino({ consenso_padrino: true });
    await invia({ ...dati, chiave: chiave(), beneficiario: chiusa.codice, costoCentesimi: 25000 }, [PNG, PNG, PNG]).expect(201);
    expect(await prisma.richiesta.findFirstOrThrow({ where: { bambino_id: chiusa.id }, include: { foto: true } })).toMatchObject({ costo_centesimi: 25000, foto: [] });
    expect(await prisma.contenuto.count({ where: { bambino_id: chiusa.id, visibilita: "pubblica" } })).toBe(0);
    const [fissa, nascosta] = [await categoria({ tipo: "voce_fissa" }), await categoria({ in_vetrina: false })];
    for (const categoriaId of [fissa.id, nascosta.id, undefined]) await invia({ ...dati, chiave: chiave(), categoriaId, file: [] }).expect(422);
  });

  it("aggiornamento: foto, pagella e notizia nella scheda, ogni testo con la sua foto (VOL-02 AC-01 e AC-06)", async () => {
    const b = await bambino();
    const lia = await adotta(b.id);
    await invia({ chiave: chiave(), tipo: "aggiornamento", beneficiario: b.codice, salute: false, testo: "Ha finito la terza.", file: [foto("pubblica", "Con la divisa"), foto("riservata"), { visibilita: "pubblica", pagella: true }] }, [PNG, PNG, PDF]).expect(201);
    const elenco = async (tipo: string) => (await chiama("get", `bambini/${b.codice}/contenuti?tipo=${tipo}`, lia).expect(200)).body.items;
    expect(await elenco("foto")).toMatchObject([{ visibilita: "pubblica", testo: "Con la divisa" }, { visibilita: "riservata", testo: null }]);
    expect(await elenco("pagella")).toMatchObject([{ visibilita: "riservata" }]);
    expect(await elenco("notizia")).toMatchObject([{ testo: "Ha finito la terza." }]);
    for (const altro of [{ beneficiario: b.famiglia }, { beneficiario: "BAM-0" }]) await invia({ chiave: chiave(), tipo: "aggiornamento", file: [foto()], ...altro }, [PNG]).expect(422);
    await invia({ chiave: chiave(), tipo: "aggiornamento", beneficiario: b.codice, file: [foto()] }, [PDF]).expect(422); // un PDF non è una foto
    await invia({ chiave: chiave(), tipo: "aggiornamento", beneficiario: b.codice, file: [] }).expect(422); // vuoto
  });

  it("i testi sulla salute vanno solo nel campo sanitario, e solo con il consenso (VOL-02 AC-07)", async () => {
    const [si, no] = [await bambino(), await bambino({ consenso_padrino: true, consenso_pubblicazione: true })];
    const dati = { tipo: "aggiornamento", testo: "Ha la malaria.", file: [foto("riservata", "In ospedale")] };
    await invia({ ...dati, chiave: chiave(), beneficiario: si.codice }, [PNG]).expect(400); // manca la risposta
    expect((await invia({ ...dati, chiave: chiave(), beneficiario: si.codice, salute: true }, [PNG]).expect(201)).body.avviso).toBeNull();
    expect((await prisma.datoSanitario.findMany({ where: { bambino_id: si.id } })).map((n) => n.testo)).toEqual(["Ha la malaria.\n\nIn ospedale"]);
    const k = chiave();
    for (const ripetuto of [false, true]) expect((await invia({ ...dati, chiave: k, beneficiario: no.codice, salute: true }, [PNG]).expect(201)).body).toMatchObject({ ripetuto, avviso: NOTA_SENZA_CONSENSO });
    expect(await prisma.datoSanitario.count({ where: { bambino_id: no.id } })).toBe(0);
    const contenuti = await prisma.contenuto.findMany({ where: { bambino_id: { in: [si.id, no.id] } } });
    expect(contenuti.map((c) => [c.tipo, c.testo_referente])).toEqual([["foto", null], ["foto", null]]);
    expect(JSON.stringify(await prisma.registroModifiche.findMany({ where: { record_id: { in: [si.id, no.id] } } }))).not.toContain("malaria");
  });

  it("prove senza un aiuto pagato: foto nella scheda e una segnalazione (VOL-01)", async () => {
    const b = await bambino();
    const { id: categoriaId, nome } = await categoria();
    const segnalate = () => prisma.segnalazione.findMany({ where: { tipo: "aiuto_senza_intervento", record_id: b.id } });
    const dati = () => ({ chiave: chiave(), tipo: "aggiornamento", beneficiario: b.codice, categoriaId, senzaIntervento: true, file: [foto()] });
    const primo = dati();
    await invia(primo, [PNG]).expect(201);
    await invia(primo, [PNG]).expect(201); // ripetuto
    await invia(dati(), [PNG]).expect(201); // altre foto dello stesso aiuto
    expect(await prisma.contenuto.count({ where: { bambino_id: b.id } })).toBe(2);
    const [s, ...altre] = await segnalate();
    expect(altre).toEqual([]);
    expect(s!.descrizione).toContain(`(${nome}) per ${b.codice}`);
    expect(s!.descrizione).not.toMatch(/Segreto|Grace/);

    // Senza la richiesta del bot, o se un aiuto pagato c'è, non si segnala niente.
    const c = await bambino();
    await invia({ ...dati(), beneficiario: c.codice, senzaIntervento: undefined }, [PNG]).expect(201);
    await aiuto({ bambino_id: c.id });
    await invia({ ...dati(), beneficiario: c.codice }, [PNG]).expect(201);
    expect(await prisma.segnalazione.count({ where: { record_id: c.id } })).toBe(0);
  });

  it("una famiglia senza aiuti pagati: invio rifiutato e segnalato una volta (VOL-01, FR-BOT-06)", async () => {
    const b = await bambino();
    const dati = { chiave: chiave(), tipo: "aiuto_consegnato", beneficiario: b.famiglia, senzaIntervento: true, file: [] };
    expect((await invia(dati).expect(422)).body.detail).toContain("non ci sono aiuti pagati");
    await invia(dati).expect(422);
    const { id } = await prisma.invioBot.findUniqueOrThrow({ where: { chiave_invio: dati.chiave } });
    expect(await prisma.segnalazione.count({ where: { record_id: id } })).toBe(1);
  });

  it("un invio ripetuto, anche due volte insieme, non crea doppioni (FR-BOT-06)", async () => {
    const b = await bambino();
    const dati = { chiave: chiave(), tipo: "aggiornamento", beneficiario: b.codice, file: [foto()] };
    const prima = await quantiFile();
    const insieme = await Promise.all([0, 1, 2].map(() => invia(dati, [PNG]).expect(201)));
    expect(insieme.filter((r) => !r.body.ripetuto)).toHaveLength(1);
    expect(new Set(insieme.map((r) => r.body.id)).size).toBe(1);
    expect((await invia(dati, [PNG]).expect(201)).body.ripetuto).toBe(true);
    expect(await prisma.contenuto.count({ where: { bambino_id: b.id } })).toBe(1);
    expect(await quantiFile()).toBe(prima + 1);
    await invia(dati, [PNG], (await collegata("Ugo", ["aggiorna_schede"])).telegram).expect(409);
  });

  it("un invio rifiutato spiega il motivo, avvisa l'amministratore una volta e si può rimandare (AC-05)", async () => {
    const b = await bambino();
    const dati = { chiave: chiave(), tipo: "aggiornamento", beneficiario: b.codice, file: [foto()] };
    const prima = await quantiFile();
    for (let i = 0; i < 2; i++) await invia(dati, [Buffer.from("non è una foto")]).expect(422);
    const { id } = await prisma.invioBot.findUniqueOrThrow({ where: { chiave_invio: dati.chiave } });
    const avvisi = await prisma.segnalazione.findMany({ where: { record_id: id } });
    expect(avvisi).toHaveLength(1);
    expect(avvisi[0]).toMatchObject({ tipo: "invio_bot_rifiutato", descrizione: expect.stringMatching(/Vera Rossi.*JPG o PNG/) });
    expect(await quantiFile()).toBe(prima);
    await invia(dati, [PNG]).expect(201);
    expect(await prisma.invioBot.findUniqueOrThrow({ where: { id } })).toMatchObject({ esito: "elaborato", motivo_rifiuto: null });
    // Senza il permesso non passa, e l'amministratore lo sa (VOL-01 AC-06).
    const negato = { ...dati, chiave: chiave() };
    await invia(negato, [PNG], pia.telegram).expect(403);
    expect(await prisma.invioBot.findUniqueOrThrow({ where: { chiave_invio: negato.chiave } })).toMatchObject({ esito: "rifiutato" });
    // Un corpo scritto male è un errore del bot, non un rifiuto.
    await invia({ ...dati, chiave: chiave(), file: [] }, [PNG]).expect(400);
    await invia({ ...dati, chiave: chiave(), altro: 1 }, [PNG]).expect(400);
    await bot("post", "invii", vera.telegram).field("dati", "non è json").expect(400);
  });
});
