import { randomBytes } from "node:crypto";
import { mkdtemp, rm } from "node:fs/promises";
import type { Server } from "node:http";
import os from "node:os";
import path from "node:path";
import { INestApplication, INestApplicationContext } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import type { Ruolo } from "@prisma/client";
import request from "supertest";
import { AppModule } from "../src/app.module";
import { configuraApp } from "../src/comune/configura-app";
import { PrismaService } from "../src/comune/database/prisma.service";
import { GIORNO, Orologio } from "../src/comune/orologio/orologio";
import { ServizioSessioni } from "../src/moduli/accessi/applicazione/servizio-sessioni";
import { RepositoryUtenti } from "../src/moduli/accessi/dati/repository-utenti";
import { ServizioAdozioni } from "../src/moduli/donazioni/applicazione/servizio-adozioni";
import { ServizioCrediti } from "../src/moduli/donazioni/applicazione/servizio-crediti";
import { EmailDaInviare, InvioEmail } from "../src/moduli/notifiche/applicazione/invio-email";
import { WorkerModule } from "../src/worker.module";

// Credito solidale, adozioni e area del sostenitore. Richiede un PostgreSQL con le migrazioni applicate. Dati fittizi.
class PostinoFinto extends InvioEmail {
  readonly arrivate: EmailDaInviare[] = [];
  async invia(email: EmailDaInviare): Promise<void> {
    this.arrivate.push(email);
  }
  di = (email: string, modello: string) => this.arrivate.filter((e) => e.indirizzo === email && e.modello === modello);
}
const corsa = randomBytes(4).toString("hex");
const ORA_LEGGIBILE = (giorno: string) => new Date(`${giorno}T11:00:00Z`);

describe("credito solidale, adozioni e area del sostenitore", () => {
  let app: INestApplication;
  let worker: INestApplicationContext;
  let http: Server;
  let prisma: PrismaService;
  let cartella: string;
  let admin: string;
  let volontario: string;
  const postino = new PostinoFinto();
  const id: Record<string, string> = {};
  let oggi: Date | null = null; // null = l'ora vera
  let numero = parseInt(corsa, 16);
  let persone = 0;

  beforeAll(async () => {
    cartella = await mkdtemp(path.join(os.tmpdir(), "effata-sostegni-"));
    process.env.CARTELLA_FILE = cartella;
    process.env.ASSOCIAZIONE_IBAN = "IT00X0000000000000000000000";
    const orologio = { adesso: () => oggi ?? new Date() };
    const modulo = await Test.createTestingModule({ imports: [AppModule] }).overrideProvider(InvioEmail).useValue(postino).compile();
    app = modulo.createNestApplication();
    configuraApp(app);
    await app.init();
    const altro = await Test.createTestingModule({ imports: [WorkerModule] }).overrideProvider(InvioEmail).useValue(postino).overrideProvider(Orologio).useValue(orologio).compile();
    altro.useLogger(false);
    worker = await altro.init();
    http = app.getHttpServer();
    prisma = app.get(PrismaService);
    id.capitolo = (await prisma.capitolo.create({ data: { nome: `Sostegni ${corsa}` } })).id;
    const categoria = async (nome: string, adozione: boolean) => (await prisma.categoria.create({ data: { nome: `${nome} ${corsa}`, tipo: "richiesta_personale", capitolo_id: id.capitolo!, costo_listino_centesimi: 18000, adozione } })).id;
    id.adozione = await categoria("Adozione", true);
    id.carrozzina = await categoria("Carrozzina", false);
    const famiglia = await prisma.famiglia.create({ data: { genitore_tutore: `Mary ${corsa}`, villaggio: "Villaggioriservato", distretto: "Lira" } });
    id.famiglia = famiglia.id;
    await prisma.moduloConsenso.create({ data: { famiglia_id: famiglia.id, firmato_il: new Date("2026-01-01"), raccolto_da: "Prova", percorso_file: "x.pdf", consenso_padrino: true, consenso_compleanno: true } });
    const anna = await persona("Anna", ["amministratore"]);
    admin = anna.bearer;
    id.anna = anna.id;
    volontario = (await persona("Vera", ["volontario"])).bearer;
  });
  afterEach(() => {
    oggi = null;
  });
  afterAll(async () => {
    await worker.close();
    await app.close();
    await rm(cartella, { recursive: true, force: true });
  });

  async function persona(nome: string, ruoli: Ruolo[] = ["simpatizzante"]) {
    const email = `${nome.toLowerCase()}.${++persone}.${corsa}@esempio.invalid`;
    const { id: utenteId } = await prisma.utente.create({ data: { nome, cognome: "Rossi", email, email_confermata_il: new Date(), hash_password: "x", ruoli: { create: ruoli.map((ruolo) => ({ ruolo })) } } });
    const { tokenAccesso } = await app.get(ServizioSessioni).apriPerUtente((await app.get(RepositoryUtenti).trovaPerId(utenteId))!);
    return { id: utenteId, email, bearer: `Bearer ${tokenAccesso}` };
  }
  async function richiesta(tipo: "adozione" | "carrozzina", costo = 18000) {
    const codice = `RIC-${++numero}`;
    const bambino = tipo === "adozione" ? await prisma.bambino.create({ data: { codice: `BAM-${++numero}`, nome: "Grace", cognome: "Segreto", data_nascita: new Date("2018-05-09"), famiglia_id: id.famiglia!, villaggio: "Villaggioriservato" } }) : null;
    await prisma.richiesta.create({ data: { codice, categoria_id: id[tipo]!, bambino_id: bambino?.id, famiglia_id: bambino ? null : id.famiglia!, titolo: "Aiuto", storia: "Prova", costo_centesimi: costo, stato: "aperta" } });
    return { codice, bambino };
  }
  const chiama = (metodo: "get" | "post" | "patch", rotta: string, bearer: string, corpo?: object) => {
    const r = request(http)[metodo](`/api/v1/${rotta}`).set("Authorization", bearer);
    return corpo ? r.send(corpo) : r;
  };
  const impegna = async (bearer: string, codice: string): Promise<string> => (await chiama("post", "checkout", bearer, { voci: [{ voce: codice }], metodo: "bonifico", regolaAccettata: true }).expect(201)).body.id;
  const paga = (bearer: string, donazione: string, data = new Date(Date.now() - GIORNO).toISOString().slice(0, 10)) =>
    request(http).post(`/api/v1/donazioni/${donazione}/quietanza`).set("Authorization", bearer).field("importoCentesimi", "18000").field("data", data).attach("quietanza", Buffer.from("%PDF-1.4"), "q.pdf").expect(201);
  async function conCredito(nome: string) {
    const [primo, chi, r] = [await persona("Primo"), await persona(nome), await richiesta("carrozzina")];
    const [d1, donazione] = [await impegna(primo.bearer, r.codice), await impegna(chi.bearer, r.codice)];
    await paga(primo.bearer, d1);
    const credito: string = (await paga(chi.bearer, donazione)).body.crediti[0].id;
    return { ...chi, credito, donazione };
  }
  async function conAdozione(nome: string) {
    const [chi, r] = [await persona(nome), await richiesta("adozione")];
    const donazione = await impegna(chi.bearer, r.codice);
    await paga(chi.bearer, donazione);
    const adozione = await prisma.adozione.findFirstOrThrow({ where: { bambino_id: r.bambino!.id, stato: "attiva" } });
    return { ...chi, adozione: adozione.id, bambino: r.bambino!, donazione };
  }

  it("il credito vale solo per lo stesso tipo e importo, una volta e solo per chi ce l'ha (SOS-06)", async () => {
    const chi = await conCredito("Credito");
    const [buona, cara, altra] = [await richiesta("carrozzina"), await richiesta("carrozzina", 20000), await richiesta("adozione")];
    const [mio] = (await chiama("get", "me/crediti", chi.bearer).expect(200)).body;
    const compatibili = mio.compatibili.map((r: { codice: string }) => r.codice);
    expect(compatibili).toContain(buona.codice);
    expect(compatibili).not.toContain(cara.codice);
    expect(compatibili).not.toContain(altra.codice);
    const usa = (bearer: string, codice: string) => chiama("post", `me/crediti/${chi.credito}/utilizzo`, bearer, { richiesta: codice });
    const estraneo = await persona("Estraneo");
    await usa(estraneo.bearer, buona.codice).expect(404);
    expect((await chiama("get", "me/crediti", estraneo.bearer).expect(200)).body).toEqual([]);
    await usa(chi.bearer, cara.codice).expect(409);
    await usa(chi.bearer, altra.codice).expect(409);
    const seconda = await richiesta("carrozzina");
    const insieme = await Promise.all([usa(chi.bearer, buona.codice), usa(chi.bearer, seconda.codice)]);
    expect(insieme.map((r) => r.status).sort()).toEqual([204, 409]);
    expect(await prisma.intervento.count({ where: { richiesta: { codice: { in: [buona.codice, seconda.codice] } } } })).toBe(1);
    expect(postino.di(chi.email, "credito-usato")).toHaveLength(1);
    expect((await chiama("get", "me/sostegni", chi.bearer).expect(200)).body.interventi).toHaveLength(1);
  });

  it("se la richiesta è appena stata sostenuta il credito resta attivo", async () => {
    const chi = await conCredito("Resta");
    const r = await richiesta("carrozzina");
    await prisma.richiesta.update({ where: { codice: r.codice }, data: { stato: "sostenuta" } });
    await chiama("post", `me/crediti/${chi.credito}/utilizzo`, chi.bearer, { richiesta: r.codice }).expect(409);
    expect((await prisma.creditoSolidale.findUniqueOrThrow({ where: { id: chi.credito } })).stato).toBe("attivo");
  });

  it("annullando una donazione il cui credito è stato usato, la nuova richiesta torna aperta", async () => {
    const chi = await conCredito("Storno");
    const r = await richiesta("carrozzina");
    await chiama("post", `me/crediti/${chi.credito}/utilizzo`, chi.bearer, { richiesta: r.codice }).expect(204);
    await chiama("post", `donazioni/${chi.donazione}/annullamento`, admin, { motivo: "Bonifico mai arrivato" }).expect(200);
    expect((await prisma.richiesta.findUniqueOrThrow({ where: { codice: r.codice } })).stato).toBe("aperta");
  });

  it("due crediti uguali nella stessa donazione restano separati: uno usato, uno scaduto (FR-CAR-02)", async () => {
    const [primo, chi] = [await persona("Primo"), await persona("Doppio")];
    const codici = [(await richiesta("carrozzina")).codice, (await richiesta("carrozzina")).codice, (await richiesta("carrozzina")).codice];
    const voci = { voci: codici.map((voce) => ({ voce })), metodo: "bonifico", regolaAccettata: true };
    const [d1, d2] = [(await chiama("post", "checkout", primo.bearer, voci).expect(201)).body.id, (await chiama("post", "checkout", chi.bearer, voci).expect(201)).body.id];
    await paga(primo.bearer, d1);
    const crediti: { id: string }[] = (await paga(chi.bearer, d2)).body.crediti;
    expect(crediti).toHaveLength(3);
    const nuova = await richiesta("carrozzina");
    await chiama("post", `me/crediti/${crediti[1]!.id}/utilizzo`, chi.bearer, { richiesta: nuova.codice }).expect(204);
    oggi = new Date(Date.now() + 32 * GIORNO);
    await worker.get(ServizioCrediti).controlla();
    const quote = await prisma.quotaDonazione.findMany({ where: { donazione_id: d2 }, include: { capitolo: true, richiesta: true } });
    expect(quote.filter((q) => q.capitolo.nome === "Gestione casa famiglia Effatà")).toHaveLength(2);
    expect(quote.filter((q) => q.richiesta?.codice === nuova.codice)).toHaveLength(1);
    expect(postino.di(chi.email, "credito-scaduto")).toHaveLength(2);
  });

  it("chi ha salvato una richiesta riceve un avviso quando la sostiene un'altra persona (FR-SOS-02)", async () => {
    const [chi, salva, spento, r] = [await persona("Paga"), await persona("Salva"), await persona("Spento"), await richiesta("carrozzina")];
    const { id: richiestaId } = await prisma.richiesta.update({ where: { codice: r.codice }, data: { titolo: "Una carrozzina" } });
    const ospite = (nome: string, scade: number) => prisma.ospite.create({ data: { email: `${nome}.${++persone}.${corsa}@esempio.invalid`, informativa_versione: "1", informativa_letta_il: new Date(), scade_il: new Date(Date.now() + scade * GIORNO) } });
    const [dentro, scaduto] = [await ospite("dentro", 3), await ospite("scaduto", -1)];
    await chiama("patch", "me/preferenze", spento.bearer, { novita: false }).expect(200);
    await prisma.preferito.createMany({ data: [...[chi, salva, spento].map((p) => ({ utente_id: p.id, richiesta_id: richiestaId })), ...[dentro, scaduto].map((o) => ({ ospite_id: o.id, richiesta_id: richiestaId }))] });
    const avvisi = () => [chi, salva, spento, dentro, scaduto].map((p) => postino.di(p.email!, "preferito-sostenuto").length);
    const donazione = await impegna(chi.bearer, r.codice);
    expect(avvisi()).toEqual([0, 0, 0, 0, 0]); // l'impegno non prenota: conta il pagamento
    await paga(chi.bearer, donazione);
    expect(avvisi()).toEqual([0, 1, 0, 1, 0]);
    const [email] = postino.di(salva.email, "preferito-sostenuto");
    expect(email!.testo).toContain("Una carrozzina");
    expect(email!.testo).not.toContain("Paga"); // non si dice chi l'ha sostenuta
    // Anche quando si usa un credito solidale.
    const [conCr, altra] = [await conCredito("Usa"), await richiesta("carrozzina")];
    const { id: altraId } = await prisma.richiesta.findUniqueOrThrow({ where: { codice: altra.codice } });
    await prisma.preferito.create({ data: { utente_id: salva.id, richiesta_id: altraId } });
    await chiama("post", `me/crediti/${conCr.credito}/utilizzo`, conCr.bearer, { richiesta: altra.codice }).expect(204);
    expect(avvisi()).toEqual([0, 2, 0, 1, 0]);
  });

  it("un'email a settimana, l'avviso e poi la casa famiglia (FR-CAR-03, FR-INT-07)", async () => {
    const chi = await conCredito("Mese");
    const senza = await conCredito("Senza"); // ha spento i promemoria: resta solo l'avviso della scadenza (FR-COM-01)
    await chiama("patch", "me/preferenze", senza.bearer, { promemoria: false }).expect(200);
    const nato = Date.now();
    const crediti = worker.get(ServizioCrediti);
    for (const giorno of [1, 8, 8, 15, 22, 28, 29]) {
      oggi = new Date(nato + giorno * GIORNO);
      await crediti.controlla();
    }
    expect(postino.di(chi.email, "credito-settimanale")).toHaveLength(3);
    expect(postino.di(chi.email, "credito-in-scadenza")).toHaveLength(1);
    expect([postino.di(senza.email, "credito-settimanale").length, postino.di(senza.email, "credito-in-scadenza").length]).toEqual([0, 1]);
    oggi = new Date(nato + 32 * GIORNO);
    await crediti.controlla();
    await crediti.controlla();
    expect(postino.di(chi.email, "credito-scaduto")).toHaveLength(1);
    const quote = await prisma.quotaDonazione.findMany({ where: { donazione_id: chi.donazione }, include: { capitolo: true } });
    expect(quote.map((q) => q.capitolo.nome)).toEqual(["Gestione casa famiglia Effatà"]);
    await chiama("post", `me/crediti/${chi.credito}/utilizzo`, chi.bearer, { richiesta: (await richiesta("carrozzina")).codice }).expect(409);
  });

  it("l'area riservata mostra solo il proprio, mai cognome, villaggio o anno di nascita (SOS-07, FR-VIS-01)", async () => {
    const [chi, altro] = [await conAdozione("Area"), await persona("Altro")];
    const { body, text } = await chiama("get", "me/sostegni", chi.bearer).expect(200);
    expect(body.adozioni).toHaveLength(1);
    expect(body.adozioni[0]).toMatchObject({ nomeBambino: "Grace", distretto: "Lira", compleanno: "05-09", consensoFoto: true, annualita: [{ stato: "pagata" }] });
    for (const segreto of ["Segreto", "Villaggioriservato", "2018"]) expect(text).not.toContain(segreto);
    expect((await chiama("get", "me/sostegni", altro.bearer).expect(200)).body).toEqual({ bambinoDaTrovare: false, adozioni: [], interventi: [], inAttesa: [] });
    const anno = Number(new Date(Date.now() - GIORNO).toISOString().slice(0, 4));
    expect((await chiama("get", "me/riepiloghi", chi.bearer).expect(200)).body).toEqual([{ anno, totaleCentesimi: 18000 }]);
    expect((await chiama("get", `me/donazioni?anno=${anno - 3}`, chi.bearer).expect(200)).body.totalItems).toBe(0);
    for (const rotta of ["me/sostegni", "me/crediti", "adozioni", "crediti", "segnalazioni"]) await chiama("get", rotta, volontario).expect(403);
  });

  it("rinnovo: due promemoria, pagamento dell'anno nuovo, e chi non paga risulta non rinnovato (FR-ADO-04)", async () => {
    const [puntuale, assente, senza] = [await conAdozione("Puntuale"), await conAdozione("Assente"), await conAdozione("Senza")];
    await chiama("patch", "me/preferenze", senza.bearer, { promemoria: false }).expect(200);
    for (const a of [puntuale, assente, senza]) {
      await prisma.adozione.update({ where: { id: a.adozione }, data: { inizio: new Date("2030-03-01") } });
      await prisma.annualitaAdozione.updateMany({ where: { adozione_id: a.adozione }, data: { anno: 2030 } });
    }
    const adozioni = worker.get(ServizioAdozioni);
    const il = async (giorno: string) => {
      oggi = ORA_LEGGIBILE(giorno);
      await adozioni.controlla();
    };
    await il("2030-10-31");
    expect(postino.di(puntuale.email, "promemoria-rinnovo")).toHaveLength(0);
    await il("2030-11-01");
    await il("2030-11-30");
    expect(postino.di(puntuale.email, "promemoria-rinnovo")).toHaveLength(1);
    expect(postino.di(senza.email, "promemoria-rinnovo")).toHaveLength(0); // FR-COM-01
    const rinnova = (bearer: string, regolaAccettata = true) => chiama("post", `me/adozioni/${puntuale.adozione}/rinnovo`, bearer, { regolaAccettata, metodo: "bonifico" });
    await rinnova(assente.bearer).expect(404);
    await rinnova(puntuale.bearer, false).expect(400);
    const { body } = await rinnova(puntuale.bearer).expect(201);
    expect(body).toMatchObject({ importoCentesimi: 18000, quote: [{ nome: "Adozione di Grace, anno 2031" }] });
    expect(body.causale).toContain(`ADOZIONE ${puntuale.bambino.codice}`);
    await rinnova(puntuale.bearer).expect(409);
    await paga(puntuale.bearer, body.id);
    for (const giorno of ["2030-12-01", "2030-12-02", "2031-01-10", "2031-01-31", "2031-02-01"]) await il(giorno);
    expect(postino.arrivate.filter((e) => e.indirizzo === assente.email && e.modello === "promemoria-rinnovo").every((e) => e.testo.includes("entro il 10 dicembre"))).toBe(true);
    const anni = async (a: { adozione: string }) => (await chiama("get", `adozioni/${a.adozione}/annualita`, admin).expect(200)).body.map((x: { anno: number; stato: string }) => `${x.anno} ${x.stato}`);
    expect(await anni(puntuale)).toEqual(["2030 pagata", "2031 pagata"]);
    expect(await anni(assente)).toEqual(["2030 pagata", "2031 non_rinnovata"]);
    expect(postino.di(puntuale.email, "promemoria-rinnovo")).toHaveLength(1);
    expect(postino.di(assente.email, "promemoria-rinnovo")).toHaveLength(2);
    const nonRinnovate = (await chiama("get", "adozioni?nonRinnovate=true&pageSize=100", admin).expect(200)).body.items.map((a: { id: string }) => a.id);
    expect(nonRinnovate).toContain(assente.adozione);
    expect(nonRinnovate).not.toContain(puntuale.adozione);
  });

  it("chiusura e riaffido: il vecchio padrino vede fino alla chiusura, il nuovo tutto (AMM-03, FR-ADO-02, FR-ADO-03)", async () => {
    const vecchio = await conAdozione("Vecchio");
    const notizia = (testo: string, creato_il: Date) => prisma.contenuto.create({ data: { bambino_id: vecchio.bambino.id, tipo: "notizia", visibilita: "riservata", testo_referente: testo, creato_il, autore_id: id.anna! } });
    await prisma.adozione.update({ where: { id: vecchio.adozione }, data: { inizio: new Date(Date.now() - 60 * GIORNO) } });
    await notizia("prima", new Date(Date.now() - 20 * GIORNO));
    await notizia("dopo", new Date());
    const chiudi = (data: string, motivo = "Mancato rinnovo", bearer = admin) => chiama("post", `adozioni/${vecchio.adozione}/chiusura`, bearer, { data, motivo });
    const dieci = new Date(Date.now() - 10 * GIORNO).toISOString().slice(0, 10);
    await chiudi(dieci, " ").expect(400);
    await chiudi("2099-01-01").expect(400);
    await chiudi("2001-01-01").expect(400);
    await chiudi(dieci, "x", vecchio.bearer).expect(403);
    expect((await chiudi(dieci).expect(200)).body).toMatchObject({ stato: "chiusa", fine: dieci, motivoChiusura: "Mancato rinnovo" });
    await chiudi(dieci).expect(409);
    expect(postino.di(vecchio.email, "adozione-chiusa")).toHaveLength(1);

    const codice = `RIC-${++numero}`;
    await prisma.richiesta.create({ data: { codice, categoria_id: id.adozione!, bambino_id: vecchio.bambino.id, titolo: "Di nuovo", storia: "Prova", costo_centesimi: 18000, stato: "aperta" } });
    const nuovo = await persona("Nuovo");
    await paga(nuovo.bearer, await impegna(nuovo.bearer, codice));
    const letti = async (bearer: string) => (await chiama("get", `bambini/${vecchio.bambino.codice}/contenuti?tipo=notizia`, bearer).expect(200)).body.items.map((c: { testo: string }) => c.testo).sort();
    expect(await letti(vecchio.bearer)).toEqual(["prima"]);
    expect(await letti(nuovo.bearer)).toEqual(["dopo", "prima"]);
    expect((await chiama("get", "me/sostegni", nuovo.bearer).expect(200)).text).not.toContain(vecchio.email);
    const [chiusa] = (await chiama("get", "me/sostegni", vecchio.bearer).expect(200)).body.adozioni;
    expect(chiusa).toMatchObject({ stato: "chiusa", annoDaRinnovare: null, compleanno: null });
    await chiama("post", `me/adozioni/${vecchio.adozione}/rinnovo`, vecchio.bearer, { regolaAccettata: true, metodo: "bonifico" }).expect(409);
    await chiama("get", `bambini/${vecchio.bambino.codice}/contenuti`, (await persona("Curioso")).bearer).expect(404);
  });

  it("segnalazioni e copia della certificazione arrivano all'amministratore (SOS-08 AC-03, AC-04)", async () => {
    const [chi, altro] = [await conAdozione("Segnala"), await persona("Altra")];
    await chiama("post", "me/segnalazioni", altro.bearer, { testo: "Non mia", donazioneId: chi.donazione }).expect(404);
    await chiama("post", "me/segnalazioni", chi.bearer, { testo: "  " }).expect(400);
    await chiama("post", "me/segnalazioni", chi.bearer, { testo: "L'importo è sbagliato", donazioneId: chi.donazione }).expect(204);
    for (let i = 0; i < 2; i++) await chiama("post", "me/richieste-certificazione", chi.bearer, { anno: 2026 }).expect(204);
    const mie = async () => (await chiama("get", "segnalazioni?pageSize=100", admin).expect(200)).body.items.filter((s: { email: string }) => s.email === chi.email);
    const aperte = await mie();
    expect(aperte.map((s: { tipo: string }) => s.tipo).sort()).toEqual(["copia_certificazione", "errore_segnalato"]);
    await chiama("post", `segnalazioni/${aperte[0].id}/chiusura`, admin).expect(204);
    await chiama("post", `segnalazioni/${aperte[0].id}/chiusura`, admin).expect(404);
    expect(await mie()).toHaveLength(1);
  });
});
