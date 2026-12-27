import { randomBytes } from "node:crypto";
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
import { ServizioSessioni } from "../src/moduli/accessi/applicazione/servizio-sessioni";
import { RepositoryUtenti } from "../src/moduli/accessi/dati/repository-utenti";
import { InvioEmail } from "../src/moduli/notifiche/applicazione/invio-email";

// Interventi, checklist e prove. Richiede un PostgreSQL con le migrazioni applicate. Dati fittizi.
class PostinoFinto extends InvioEmail {
  async invia(): Promise<void> {}
}
const corsa = randomBytes(4).toString("hex");
const PNG = Buffer.from("89504e470d0a1a0a0000000d49484452", "hex");
const PDF = Buffer.from("%PDF-1.4");

describe("interventi e prove di realizzazione (VOL-01, SOS-07, FR-INT-03)", () => {
  let app: INestApplication;
  let http: Server;
  let prisma: PrismaService;
  let cartella: string;
  let numero = parseInt(corsa, 16);
  let persone = 0;
  let admin: string;
  let volontario: string;
  let senzaPermesso: string;
  let capitolo: string;

  beforeAll(async () => {
    cartella = await mkdtemp(path.join(os.tmpdir(), "effata-interventi-"));
    process.env.CARTELLA_FILE = cartella;
    process.env.ASSOCIAZIONE_IBAN = "IT00X0000000000000000000000";
    const modulo = await Test.createTestingModule({ imports: [AppModule] }).overrideProvider(InvioEmail).useValue(new PostinoFinto()).compile();
    app = modulo.createNestApplication();
    configuraApp(app);
    await app.init();
    http = app.getHttpServer();
    prisma = app.get(PrismaService);
    capitolo = (await prisma.capitolo.create({ data: { nome: `Interventi ${corsa}` } })).id;
    admin = (await persona("Anna", ["amministratore"])).bearer;
    volontario = (await persona("Vera", ["volontario"], ["carica_prove"])).bearer;
    senzaPermesso = (await persona("Ugo", ["volontario"], ["aggiorna_schede"])).bearer;
  });
  afterAll(async () => {
    await app?.close();
    await rm(cartella, { recursive: true, force: true });
  });

  async function persona(nome: string, ruoli: Ruolo[] = ["simpatizzante"], permessi: string[] = []) {
    const email = `${nome.toLowerCase()}.${++persone}.${corsa}@esempio.invalid`;
    const { id } = await prisma.utente.create({ data: { nome, cognome: "Rossi", email, email_confermata_il: new Date(), hash_password: "x", ruoli: { create: ruoli.map((ruolo) => ({ ruolo })) }, permessi: { create: permessi.map((azione) => ({ azione })) } } });
    const { tokenAccesso } = await app.get(ServizioSessioni).apriPerUtente((await app.get(RepositoryUtenti).trovaPerId(id))!);
    return { id, bearer: `Bearer ${tokenAccesso}` };
  }
  const chiama = (metodo: "get" | "post" | "patch" | "delete", rotta: string, bearer: string, corpo?: object) => {
    const r = request(http)[metodo](`/api/v1/${rotta}`).set("Authorization", bearer);
    return corpo ? r.send(corpo) : r;
  };
  // Un bambino con un padrino, e un aiuto per lui pagato da un'altra persona.
  async function pagato(voci: string[], consenso = true) {
    const n = ++numero;
    const categoria = await prisma.categoria.create({ data: { nome: `Aiuto ${n} ${corsa}`, tipo: "richiesta_personale", capitolo_id: capitolo, voci_checklist: { create: voci.map((nome, ordine) => ({ nome, ordine })) } }, include: { voci_checklist: { orderBy: { ordine: "asc" } } } });
    const famiglia = await prisma.famiglia.create({ data: { codice: `FAM-${n}`, genitore_tutore: "Mary Segreto", villaggio: `Villaggio${n}`, distretto: "Lira" } });
    await prisma.moduloConsenso.create({ data: { famiglia_id: famiglia.id, firmato_il: new Date("2026-01-01"), raccolto_da: "Prova", percorso_file: "x.pdf", consenso_padrino: consenso } });
    const bambino = await prisma.bambino.create({ data: { codice: `BAM-${n}`, nome: "Joseph", cognome: "Segreto", data_nascita: new Date("2018-05-09"), famiglia_id: famiglia.id, villaggio: `Villaggio${n}` } });
    const codice = `RIC-${n}`;
    await prisma.richiesta.create({ data: { codice, categoria_id: categoria.id, bambino_id: bambino.id, titolo: "Una carrozzina", storia: "Prova", costo_centesimi: 5000, stato: "aperta" } });
    const chi = await persona("Dona");
    const { body: impegno } = await chiama("post", "checkout", chi.bearer, { voci: [{ voce: codice }], metodo: "bonifico", regolaAccettata: true }).expect(201);
    const ieri = new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);
    await request(http).post(`/api/v1/donazioni/${impegno.id}/quietanza`).set("Authorization", chi.bearer).field("importoCentesimi", "5000").field("data", ieri).attach("quietanza", PDF, "q.pdf").expect(201);
    const { body: elenco } = await chiama("get", `interventi?testo=RIC-${n}`, volontario).expect(200);
    expect(elenco.totalItems).toBe(1);
    const { body: scheda } = await chiama("get", `interventi/${elenco.items[0].id}`, volontario).expect(200);
    return { ...chi, id: scheda.id as string, scheda, riga: elenco.items[0], donazione: impegno.id as string, categoria, bambino, n };
  }
  const carica = (i: { id: string }, provaId: string, file = PNG, bearer = volontario) => request(http).post(`/api/v1/interventi/${i.id}/prove/${provaId}/file`).set("Authorization", bearer).attach("file", file, "foto.png");
  const fileSulDisco = async () => (await readdir(path.join(cartella, "prove")).catch(() => [])).length;

  it("dal pagamento alle prove: con l'ultima è rendicontato e chi ha donato vede le foto (AC-01, AC-02)", async () => {
    const i = await pagato(["Foto della consegna", "Fattura"]);
    expect(i.riga).toMatchObject({ stato: "pagato", beneficiario: `Joseph (BAM-${i.n})`, proveMancanti: ["Foto della consegna", "Fattura"] });
    expect(JSON.stringify(i.scheda)).not.toContain("Segreto");
    const [foto, fattura] = i.scheda.prove;
    const { body: prima } = await carica(i, foto.id).expect(201);
    expect(prima).toMatchObject({ stato: "in_corso", proveMancanti: ["Fattura"] });
    await carica(i, foto.id).expect(201); // una voce può avere più foto
    const { body: dopo } = await carica(i, fattura.id, PDF).expect(201);
    expect(dopo).toMatchObject({ stato: "rendicontato", proveMancanti: [], rendicontatoIl: expect.any(String) });

    const { body: mio } = await chiama("get", `me/interventi/${i.id}`, i.bearer).expect(200);
    expect(mio).toMatchObject({ stato: "rendicontato", nomeBambino: "Joseph", consensoFoto: true });
    expect(mio.prove.map((p: { nome: string; file: { tipo: string }[] }) => [p.nome, p.file.map((f) => f.tipo)])).toEqual([["Foto della consegna", ["foto", "foto"]], ["Fattura", ["documento"]]]);
    const { body: link } = await chiama("get", `media/${mio.prove[0].file[0].id}`, i.bearer).expect(200);
    await request(http).get(link.url).expect(200).expect("content-type", "image/png");
    await chiama("patch", `interventi/${i.id}`, volontario, { stato: "realizzato" }).expect(409);
    expect((await chiama("get", `interventi?mostra=rendicontati&testo=RIC-${i.n}`, admin).expect(200)).body.totalItems).toBe(1);
  });

  it("le prove le vede solo chi ha pagato: non il padrino del bambino, non altri (FR-VIS-01, SOS-07 AC-06)", async () => {
    const i = await pagato(["Foto della consegna"]);
    const [padrino, altro] = [await persona("Padrino", ["sostenitore"]), await persona("Altro")];
    const { id: sostenitore_id } = await prisma.sostenitore.create({ data: { utente_id: padrino.id, nome: "Padrino", cognome: "Rossi", tipo: "persona" } });
    await prisma.adozione.create({ data: { sostenitore_id, bambino_id: i.bambino.id, importo_annuale_centesimi: 18000, inizio: new Date("2026-01-01") } });
    const { body } = await carica(i, i.scheda.prove[0].id).expect(201);
    const fileId = body.prove[0].file[0].id;
    for (const { bearer } of [padrino, altro]) {
      await chiama("get", `me/interventi/${i.id}`, bearer).expect(404);
      await chiama("get", `media/${fileId}`, bearer).expect(404);
    }
    const contenuti = async (bearer: string) => (await chiama("get", `bambini/BAM-${i.n}/contenuti`, bearer).expect(200)).body.totalItems;
    expect([await contenuti(padrino.bearer), await contenuti(admin)]).toEqual([0, 1]);
    await chiama("get", `media/${fileId}`, i.bearer).expect(200);
  });

  it("senza il consenso della famiglia chi dona vede solo stato e date (AC-03)", async () => {
    const i = await pagato(["Foto della consegna"], false);
    const { body } = await carica(i, i.scheda.prove[0].id).expect(201);
    const { body: mio } = await chiama("get", `me/interventi/${i.id}`, i.bearer).expect(200);
    expect(mio).toMatchObject({ stato: "rendicontato", consensoFoto: false });
    expect(mio.prove[0]).toMatchObject({ file: [], completataIl: expect.any(String) });
    await chiama("get", `media/${body.prove[0].file[0].id}`, i.bearer).expect(404);
  });

  it("file non valido o senza permesso: niente viene salvato (AC-05, AC-06)", async () => {
    const i = await pagato(["Foto della consegna"]);
    const [prova, prima] = [i.scheda.prove[0].id, await fileSulDisco()];
    await carica(i, prova, Buffer.from("ciao")).expect(400);
    for (const bearer of [senzaPermesso, i.bearer]) {
      await carica(i, prova, PNG, bearer).expect(403);
      await chiama("get", "interventi", bearer).expect(403);
      await chiama("patch", `interventi/${i.id}`, bearer, { stato: "in_corso" }).expect(403);
    }
    const altro = await pagato(["Foto della consegna"]);
    await carica(altro, prova).expect(404); // la voce è di un altro intervento
    expect(await fileSulDisco()).toBe(prima);
    expect((await chiama("get", `interventi/${i.id}`, admin).expect(200)).body.stato).toBe("pagato");
  });

  it("una prova sbagliata la nasconde o la elimina solo l'amministratore, e resta nel registro (AC-07)", async () => {
    const i = await pagato(["Foto della consegna"]);
    const { body } = await carica(i, i.scheda.prove[0].id).expect(201);
    const rotta = `interventi/${i.id}/file/${body.prove[0].file[0].id}`;
    await chiama("patch", rotta, volontario, { nascosto: true }).expect(403);
    await chiama("delete", rotta, volontario).expect(403);
    expect((await chiama("patch", rotta, admin, { nascosto: true }).expect(200)).body).toMatchObject({ stato: "in_corso", rendicontatoIl: null, proveMancanti: ["Foto della consegna"] });
    expect((await chiama("get", `me/interventi/${i.id}`, i.bearer).expect(200)).body.prove[0]).toMatchObject({ file: [], completataIl: null });
    expect((await chiama("patch", rotta, admin, { nascosto: false }).expect(200)).body.stato).toBe("rendicontato");
    const prima = await fileSulDisco();
    expect((await chiama("delete", rotta, admin).expect(200)).body).toMatchObject({ stato: "in_corso", proveMancanti: ["Foto della consegna"] });
    expect(await fileSulDisco()).toBe(prima - 1);
    await chiama("delete", rotta, admin).expect(404);
    const registro = await prisma.registroModifiche.findMany({ where: { record_id: body.prove[0].file[0].id }, orderBy: { creato_il: "asc" } });
    expect(registro.map((r) => r.campo)).toEqual(["creazione", "nascosto", "nascosto", "eliminazione"]);
  });

  it("la checklist è una copia: cambiarla vale solo per gli interventi nuovi (FR-CAT-01)", async () => {
    const i = await pagato(["Foto della consegna", "Contratto"]);
    const rotta = `categorie/${i.categoria.id}/voci-checklist`;
    await chiama("post", rotta, admin, { nome: "Fattura", ordine: 3 }).expect(201);
    await chiama("patch", `${rotta}/${i.categoria.voci_checklist[0]!.id}`, admin, { nome: "Foto finale" }).expect(200);
    await chiama("delete", `${rotta}/${i.categoria.voci_checklist[1]!.id}`, admin).expect(204);
    expect((await chiama("get", `interventi/${i.id}`, volontario).expect(200)).body.proveMancanti).toEqual(["Foto della consegna", "Contratto"]);
    // Senza una checklist si chiede almeno la foto della consegna.
    expect((await pagato([])).scheda.proveMancanti).toEqual(["Foto della consegna"]);
  });

  it("due prove caricate insieme: l'intervento risulta comunque rendicontato", async () => {
    const i = await pagato(["Foto della consegna", "Fattura"]);
    await Promise.all(i.scheda.prove.map((p: { id: string }) => carica(i, p.id).expect(201)));
    expect((await chiama("get", `interventi/${i.id}`, admin).expect(200)).body.stato).toBe("rendicontato");
  });

  it("lo stato si segna a mano; una donazione si annulla solo se l'aiuto non è partito (FR-DON-02)", async () => {
    const [fermo, partito] = [await pagato(["Foto della consegna"]), await pagato(["Foto della consegna"])];
    await chiama("patch", `interventi/${partito.id}`, volontario, { stato: "realizzato" }).expect(200);
    await chiama("patch", `interventi/${partito.id}`, volontario, { stato: "rendicontato" }).expect(400);
    const annulla = (i: { donazione: string }) => chiama("post", `donazioni/${i.donazione}/annullamento`, admin, { motivo: "Bonifico mai arrivato" });
    await annulla(partito).expect(409);
    expect((await annulla(fermo)).status).toBeLessThan(300);
    await chiama("get", `interventi/${fermo.id}`, admin).expect(404);
  });
});
