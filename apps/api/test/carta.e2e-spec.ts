import { randomBytes } from "node:crypto";
import type { Server } from "node:http";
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
import { FirmaNonValida, type NuovaSessione, Pagamenti, PagamentiNonDisponibili, type SessionePagamento } from "../src/moduli/donazioni/applicazione/pagamenti";
import { ServizioCarta } from "../src/moduli/donazioni/applicazione/servizio-carta";
import { EmailDaInviare, InvioEmail } from "../src/moduli/notifiche/applicazione/invio-email";
import { WorkerModule } from "../src/worker.module";

// Richiede un PostgreSQL raggiungibile con DATABASE_URL e le migrazioni applicate. Dati fittizi, Stripe finto.
class PostinoFinto extends InvioEmail {
  readonly arrivate: EmailDaInviare[] = [];
  async invia(email: EmailDaInviare): Promise<void> {
    this.arrivate.push(email);
  }
  di = (email: string) => this.arrivate.filter((e) => e.indirizzo === email).map((e) => e.modello);
}
const corsa = randomBytes(4).toString("hex");

class StripeFinto extends Pagamenti {
  readonly sessioni = new Map<string, SessionePagamento>();
  readonly aperte: NuovaSessione[] = [];
  spento = false;
  private numero = 0;

  get attivi() {
    return !this.spento;
  }
  async crea(sessione: NuovaSessione): Promise<string> {
    if (this.spento) throw new PagamentiNonDisponibili();
    this.aperte.push(sessione);
    const id = `cs_test_${corsa}${++this.numero}`;
    this.sessioni.set(id, { id, pagamentoId: null, pagata: false, importoCentesimi: sessione.righe.reduce((s, r) => s + r.importoCentesimi, 0), metodo: "carta", pagataIl: null, metadati: sessione.metadati });
    return `https://stripe.invalid/${id}`;
  }
  paga(id: string, metodo: "carta" | "satispay" = "carta", pagataIl = new Date()) {
    Object.assign(this.sessioni.get(id)!, { pagata: true, pagamentoId: `pi_${id}`, metodo, pagataIl });
  }
  async leggi(id: string) {
    if (this.spento) throw new PagamentiNonDisponibili();
    return this.sessioni.get(id) ?? null;
  }
  daNotifica(corpo: Buffer, firma: string) {
    if (firma !== "buona") throw new FirmaNonValida();
    const id = JSON.parse(corpo.toString()).id as string;
    return { id, metadati: this.sessioni.get(id)?.metadati ?? {} };
  }
  async concluseDal() {
    return [...this.sessioni.values()].filter((s) => s.pagata);
  }
}

describe("donare con carta (SOS-04)", () => {
  let app: INestApplication;
  let worker: INestApplicationContext;
  let http: Server;
  let prisma: PrismaService;
  const postino = new PostinoFinto();
  const stripe = new StripeFinto();
  const id: Record<string, string> = {};
  let numero = parseInt(corsa, 16);
  let persone = 0;

  beforeAll(async () => {
    process.env.ASSOCIAZIONE_IBAN = "IT00X0000000000000000000000";
    const modulo = await Test.createTestingModule({ imports: [AppModule] }).overrideProvider(InvioEmail).useValue(postino).overrideProvider(Pagamenti).useValue(stripe).compile();
    app = modulo.createNestApplication({ rawBody: true });
    configuraApp(app);
    await app.init();
    const altro = await Test.createTestingModule({ imports: [WorkerModule] }).overrideProvider(InvioEmail).useValue(postino).overrideProvider(Pagamenti).useValue(stripe).compile();
    altro.useLogger(false);
    worker = await altro.init();
    http = app.getHttpServer();
    prisma = app.get(PrismaService);
    const capitolo = await prisma.capitolo.create({ data: { nome: `Carta ${corsa}` } });
    const categoria = async (nome: string, tipo: "richiesta_personale" | "voce_fissa", listino: number, adozione = false) =>
      (await prisma.categoria.create({ data: { nome: `${nome} ${corsa}`, tipo, capitolo_id: capitolo.id, costo_listino_centesimi: listino, adozione } })).id;
    id.adozione = await categoria("Adozione", "richiesta_personale", 18000, true);
    id.carrozzina = await categoria("Carrozzina", "richiesta_personale", 25000);
    id.materassi = await categoria("Materassi", "voce_fissa", 1000);
    id.famiglia = (await prisma.famiglia.create({ data: { genitore_tutore: `Mary ${corsa}`, villaggio: "Lira", distretto: "Lira" } })).id;
  });
  afterEach(() => {
    stripe.spento = false;
  });
  afterAll(async () => {
    await worker.close();
    await app.close();
  });

  async function persona(nome: string, ruoli: Ruolo[] = ["simpatizzante"]) {
    const email = `${nome.toLowerCase()}.${++persone}.${corsa}@esempio.invalid`;
    const utente = await prisma.utente.create({ data: { nome, cognome: "Rossi", email, email_confermata_il: new Date(), hash_password: "x", ruoli: { create: ruoli.map((ruolo) => ({ ruolo })) } } });
    const { tokenAccesso } = await app.get(ServizioSessioni).apriPerUtente((await app.get(RepositoryUtenti).trovaPerId(utente.id))!);
    return { id: utente.id, email, bearer: `Bearer ${tokenAccesso}` };
  }
  async function richiesta(tipo: "adozione" | "carrozzina" = "carrozzina") {
    const codice = `RIC-${++numero}`;
    const bambino = tipo === "adozione" ? await prisma.bambino.create({ data: { codice: `BAM-${++numero}`, nome: "Grace", cognome: "Segreto", data_nascita: new Date("2018-05-01"), famiglia_id: id.famiglia!, villaggio: "Lira" } }) : null;
    const riga = await prisma.richiesta.create({ data: { codice, categoria_id: id[tipo]!, bambino_id: bambino?.id, famiglia_id: bambino ? null : id.famiglia!, titolo: "Aiuto", storia: "Prova", costo_centesimi: tipo === "adozione" ? 18000 : 25000, stato: "aperta" } });
    return { ...riga, codice };
  }
  const post = (rotta: string, bearer: string, corpo?: object) => request(http).post(`/api/v1/${rotta}`).set("Authorization", bearer).send(corpo);
  const checkout = (bearer: string, voci: object[], altro: object = {}) => post("checkout", bearer, { voci, metodo: "carta", regolaAccettata: true, ...altro });
  const apri = async (bearer: string, ...codici: string[]): Promise<string> => (await checkout(bearer, codici.map((voce) => ({ voce }))).expect(201)).body.urlPagamento.split("/").at(-1);
  const verifica = (sessione: string, bearer: string) => post(`me/pagamenti/${sessione}/verifica`, bearer);
  const notifica = (sessione: string, firma = "buona") => request(http).post("/api/v1/webhook/stripe").set("stripe-signature", firma).send({ id: sessione });
  const donazioni = (utente: { id: string }) => prisma.donazione.findMany({ where: { sostenitore: { utente_id: utente.id } }, include: { quote: true, crediti_solidali: true } });
  const stato = async (r: { id: string }) => (await prisma.richiesta.findUniqueOrThrow({ where: { id: r.id } })).stato;

  it("dal carrello alla donazione confermata, con il ringraziamento (AC-01, AC-05)", async () => {
    const laura = await persona("Laura");
    const r = await richiesta("adozione");
    await post("me/carrello", laura.bearer, { voce: r.codice }).expect(204);
    const sessione = await apri(laura.bearer, r.codice);
    const inviata = stripe.aperte.at(-1)!;
    expect(inviata).toMatchObject({ email: laura.email, righe: [{ nome: `Adozione ${corsa} ${r.codice}`, importoCentesimi: 18000 }] });
    expect(JSON.stringify(inviata)).not.toMatch(/Grace|Segreto/); // a Stripe nessun nome di bambino
    // Prima del pagamento nel gestionale non c'è niente (AC-02).
    expect(await donazioni(laura)).toEqual([]);
    expect((await verifica(sessione, laura.bearer).expect(200)).body).toEqual({ donazioneId: null });
    expect([await stato(r), postino.di(laura.email)]).toEqual(["aperta", []]);

    stripe.paga(sessione);
    const { donazioneId } = (await verifica(sessione, laura.bearer).expect(200)).body;
    const { body } = await request(http).get(`/api/v1/me/donazioni/${donazioneId}`).set("Authorization", laura.bearer).expect(200);
    expect(body).toMatchObject({ stato: "confermata", metodo: "carta", importoCentesimi: 18000, decadeIl: null, crediti: [] });
    expect(await stato(r)).toBe("sostenuta");
    expect(postino.di(laura.email)).toEqual(["conferma-donazione"]);
    expect(await prisma.adozione.count({ where: { bambino_id: r.bambino_id!, stato: "attiva" } })).toBe(1);
    expect(await prisma.carrello.count({ where: { utente_id: laura.id } })).toBe(0);
    expect((await prisma.ruoloUtente.findMany({ where: { utente_id: laura.id } })).map((x) => x.ruolo)).toEqual(["sostenitore"]);
  });

  it("pagamento rifiutato o abbandonato: niente donazione, il carrello resta e si può riprovare (AC-02)", async () => {
    const chi = await persona("Riprova");
    const r = await richiesta();
    await post("me/carrello", chi.bearer, { voce: r.codice }).expect(204);
    const fallita = await apri(chi.bearer, r.codice);
    await notifica(fallita).expect(200);
    expect((await verifica(fallita, chi.bearer).expect(200)).body).toEqual({ donazioneId: null });
    await worker.get(ServizioCarta).controlla();
    expect([await donazioni(chi), await stato(r), postino.di(chi.email)]).toEqual([[], "aperta", []]);
    expect(await prisma.carrello.count({ where: { utente_id: chi.id } })).toBe(1);

    const riuscita = await apri(chi.bearer, r.codice);
    stripe.paga(riuscita);
    await notifica(riuscita).expect(200);
    expect([(await donazioni(chi)).length, await stato(r)]).toEqual([1, "sostenuta"]);
  });

  it("notifica, ritorno e controllo periodico insieme: una donazione e un'email sole (AC-04)", async () => {
    const chi = await persona("Tre");
    const r = await richiesta();
    const sessione = await apri(chi.bearer, r.codice);
    stripe.paga(sessione, "satispay", new Date(Date.now() - 2 * GIORNO));
    const esiti = await Promise.all([notifica(sessione), notifica(sessione), verifica(sessione, chi.bearer), worker.get(ServizioCarta).controlla()]);
    expect(esiti.slice(0, 3).map((e) => (e as request.Response).status)).toEqual([200, 200, 200]);
    await notifica(sessione).expect(200);
    const trovate = await donazioni(chi);
    expect(trovate).toHaveLength(1);
    expect(trovate[0]).toMatchObject({ metodo: "satispay", stripe_id: `pi_${sessione}`, crediti_solidali: [] });
    expect(Date.now() - trovate[0]!.pagata_il.getTime()).toBeGreaterThan(GIORNO); // vale il giorno del pagamento
    expect(postino.di(chi.email)).toEqual(["conferma-donazione"]);
  });

  it("la conferma mai arrivata la recupera il controllo periodico (AC-04)", async () => {
    const chi = await persona("Persa");
    const r = await richiesta();
    stripe.paga(await apri(chi.bearer, r.codice));
    expect(await worker.get(ServizioCarta).controlla()).toBe(1);
    expect(await worker.get(ServizioCarta).controlla()).toBe(0);
    expect([await stato(r), postino.di(chi.email).length]).toEqual(["sostenuta", 1]);
  });

  it("chi paga dopo ha il credito solidale; la voce fissa va a buon fine (AC-03)", async () => {
    const [uno, due] = [await persona("Uno"), await persona("Due")];
    const r = await richiesta();
    const prima = await apri(uno.bearer, r.codice);
    const seconda = (await checkout(due.bearer, [{ voce: r.codice }, { voce: id.materassi, importoCentesimi: 3000 }]).expect(201)).body.urlPagamento.split("/").at(-1);
    stripe.paga(prima);
    stripe.paga(seconda);
    await Promise.all([notifica(prima).expect(200), notifica(seconda).expect(200)]);
    const [a, b] = [(await donazioni(uno))[0]!, (await donazioni(due))[0]!];
    expect(a.crediti_solidali.length + b.crediti_solidali.length).toBe(1);
    expect(b.quote.filter((q) => q.categoria_id === id.materassi)).toHaveLength(1);
    expect(await prisma.intervento.count({ where: { richiesta_id: r.id } })).toBe(1);
    await checkout(due.bearer, [{ voce: r.codice }]).expect(409); // già sostenuta: non si paga più
  });

  it("firma falsa, pagamenti di altri e del calendario solidale non registrano niente", async () => {
    const [mia, altra, volontario] = [await persona("Mia"), await persona("Altra"), await persona("Vera", ["volontario"])];
    const sessione = await apri(mia.bearer, (await richiesta()).codice);
    stripe.paga(sessione);
    await notifica(sessione, "falsa").expect(400);
    await request(http).post("/api/v1/webhook/stripe").send({ id: sessione }).expect(400);
    await verifica(sessione, altra.bearer).expect(404);
    await verifica("cs_test_inesistente", mia.bearer).expect(404);
    await verifica("non-valida", mia.bearer).expect(404);
    await verifica(sessione, volontario.bearer).expect(403);
    await checkout(volontario.bearer, [{ voce: (await richiesta()).codice }]).expect(403);
    expect(await donazioni(mia)).toEqual([]);
    const calendario = { id: `cs_test_cal${corsa}`, pagamentoId: `pi_cal${corsa}`, pagata: true, importoCentesimi: 5000, metodo: "carta" as const, pagataIl: new Date(), metadati: { giorno: "12" } };
    stripe.sessioni.set(calendario.id, calendario);
    await notifica(calendario.id).expect(200);
    await worker.get(ServizioCarta).controlla();
    expect(await prisma.donazione.count({ where: { stripe_id: calendario.pagamentoId } })).toBe(0);
    expect(await donazioni(mia)).toHaveLength(1); // il controllo ha recuperato quella vera
  });

  it("regola da accettare, bonifico già in attesa e Stripe spento: niente cambia", async () => {
    const chi = await persona("Regole");
    const r = await richiesta();
    const voci = [{ voce: r.codice }];
    await checkout(chi.bearer, voci, { regolaAccettata: false }).expect(400);
    await checkout(chi.bearer, voci, { metodo: "contanti" }).expect(400);
    const metodi = () => request(http).get("/api/v1/checkout").set("Authorization", chi.bearer).expect(200);
    expect((await metodi()).body).toEqual({ carta: true, bonifico: true });
    await request(http).get("/api/v1/checkout").expect(401);
    stripe.spento = true;
    expect((await metodi()).body).toEqual({ carta: false, bonifico: true });
    await post("me/carrello", chi.bearer, { voce: r.codice }).expect(204);
    expect((await checkout(chi.bearer, voci).expect(503)).body.detail).toContain("riprova tra poco");
    expect(await prisma.carrello.count({ where: { utente_id: chi.id } })).toBe(1); // il carrello resta intatto (cap. 13.3)
    stripe.spento = false;
    await checkout(chi.bearer, voci, { metodo: "bonifico" }).expect(201);
    expect((await checkout(chi.bearer, voci).expect(409)).body.detail).toContain("bonifico in attesa");
  });

  it("rinnovo con carta; se l'anno risulta già pagato decide l'amministratore (FR-ADO-04)", async () => {
    const chi = await persona("Rinnova");
    const r = await richiesta("adozione");
    const prima = await apri(chi.bearer, r.codice);
    stripe.paga(prima);
    await notifica(prima).expect(200);
    const adozione = await prisma.adozione.findFirstOrThrow({ where: { bambino_id: r.bambino_id! } });
    await prisma.annualitaAdozione.create({ data: { adozione_id: adozione.id, anno: 2040, importo_centesimi: 18000 } });
    const rinnova = async () => (await post(`me/adozioni/${adozione.id}/rinnovo`, chi.bearer, { regolaAccettata: true, metodo: "carta" }).expect(201)).body.urlPagamento.split("/").at(-1);
    const [a, b] = [await rinnova(), await rinnova()];
    expect(stripe.aperte.at(-1)!.urlAnnulla).toMatch(/\/area-riservata$/);
    for (const s of [a, b]) {
      stripe.paga(s);
      await notifica(s).expect(200);
    }
    expect((await prisma.annualitaAdozione.findFirstOrThrow({ where: { adozione_id: adozione.id, anno: 2040 } })).stato).toBe("pagata");
    const doppia = await prisma.donazione.findUniqueOrThrow({ where: { stripe_id: `pi_${b}` } });
    expect(await prisma.segnalazione.count({ where: { record_id: doppia.id, tipo: "rinnovo_da_verificare" } })).toBe(1);
  });
});
