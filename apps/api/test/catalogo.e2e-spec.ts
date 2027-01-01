import { randomBytes } from "node:crypto";
import { mkdtemp, rm } from "node:fs/promises";
import type { Server } from "node:http";
import os from "node:os";
import path from "node:path";
import { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { AppModule } from "../src/app.module";
import { configuraApp } from "../src/comune/configura-app";
import { PrismaService } from "../src/comune/database/prisma.service";
import { ElencoPasswordViolate } from "../src/moduli/accessi/applicazione/porte";
import { codiceTotp } from "../src/moduli/accessi/applicazione/totp";
import { CifraturaArgon2 } from "../src/moduli/accessi/infrastruttura/cifratura-argon2";
import { EmailDaInviare, InvioEmail } from "../src/moduli/notifiche/applicazione/invio-email";

// Richiede un PostgreSQL raggiungibile con DATABASE_URL e le migrazioni applicate. Dati fittizi.

class PostinoFinto extends InvioEmail {
  async invia(_email: EmailDaInviare): Promise<void> {}
}

const PASSWORD = "una-frase-lunga-e-sicura";
const corsa = randomBytes(4).toString("hex");
const indirizzo = (nome: string) => `${nome}.${corsa}@esempio.invalid`;

describe("catalogo: categorie e checklist (PRD FR-CAT-01, FR-INT-03, FR-INT-04, v3.5)", () => {
  let app: INestApplication;
  let http: Server;
  let prisma: PrismaService;
  let cartella: string;
  const segreti = new Map<string, string>();
  const emails = new Map<string, string>();
  const bearers = new Map<string, string>();
  const id: Record<string, string> = {};

  beforeAll(async () => {
    cartella = await mkdtemp(path.join(os.tmpdir(), "effata-catalogo-"));
    process.env.CARTELLA_FILE = cartella;
    process.env.LIMITE_TENTATIVI_IP = "1000";
    process.env.LIMITE_TENTATIVI_EMAIL = "1000";
    const modulo = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(InvioEmail)
      .useValue(new PostinoFinto())
      .overrideProvider(ElencoPasswordViolate)
      .useValue({ contiene: async () => false })
      .compile();
    app = modulo.createNestApplication();
    configuraApp(app);
    await app.init();
    http = app.getHttpServer();
    prisma = app.get(PrismaService);
    await creaDati();
  });

  afterAll(async () => {
    await app.close();
    await rm(cartella, { recursive: true, force: true });
  });

  async function creaUtente(nome: string, ruoli: Array<"amministratore" | "volontario" | "sostenitore" | "ospite">): Promise<void> {
    const email = indirizzo(nome);
    const utente = await prisma.utente.create({
      data: {
        nome: "Anna",
        cognome: nome,
        email,
        email_confermata_il: new Date(),
        hash_password: await new CifraturaArgon2().calcola(PASSWORD),
        ruoli: { create: ruoli.map((ruolo) => ({ ruolo })) },
      },
    });
    id[nome] = utente.id;
    emails.set(nome, email);
  }

  // Accesso con verifica in due passaggi per amministratore e volontario (come nei test dei contenuti).
  async function accedi(nome: string): Promise<string> {
    const email = emails.get(nome)!;
    const primo = await request(http).post("/api/v1/auth/accesso").send({ email, password: PASSWORD }).expect(200);
    if (primo.body.tokenAccesso) return `Bearer ${primo.body.tokenAccesso}`;
    if (primo.body.passaggio === "attivazione") {
      const { body } = await request(http).post("/api/v1/auth/due-passaggi/attivazione").send({ tokenVerifica: primo.body.tokenVerifica }).expect(200);
      const fine = await request(http)
        .post("/api/v1/auth/due-passaggi/conferma")
        .send({ tokenVerifica: primo.body.tokenVerifica, codice: codiceTotp(body.segreto, new Date()) })
        .expect(200);
      segreti.set(nome, body.segreto);
      return `Bearer ${fine.body.tokenAccesso}`;
    }
    const fine = await request(http)
      .post("/api/v1/auth/due-passaggi/verifica")
      .send({ tokenVerifica: primo.body.tokenVerifica, codice: codiceTotp(segreti.get(nome)!, new Date()) })
      .expect(200);
    return `Bearer ${fine.body.tokenAccesso}`;
  }

  async function creaDati() {
    await creaUtente("admin", ["amministratore"]);
    await creaUtente("volontario-abilitato", ["volontario"]);
    await creaUtente("volontario", ["volontario"]);
    await creaUtente("ospite", ["ospite"]);
    await prisma.permessoVolontario.create({ data: { utente_id: id["volontario-abilitato"], azione: "prepara_richieste" } });
    for (const nome of ["admin", "volontario-abilitato", "volontario", "ospite"]) {
      bearers.set(nome, await accedi(nome));
    }
    const capitolo = await prisma.capitolo.create({ data: { nome: `Animali ${corsa}` } });
    id.capitolo = capitolo.id;
  }

  const admin = () => bearers.get("admin")!;

  async function nuovaCategoria(nome: string, extra: Record<string, unknown> = {}) {
    const { body } = await request(http)
      .post("/api/v1/categorie")
      .set("Authorization", admin())
      .send({ nome: `${nome} ${corsa}`, tipo: "voce_fissa", gruppo: "Animali", costoListinoCentesimi: 1000, capitoloId: id.capitolo, ...extra })
      .expect(201);
    return body;
  }

  it("l'amministratore e il volontario abilitato creano una categoria; il volontario senza permesso no", async () => {
    await nuovaCategoria("Capra");
    await request(http)
      .post("/api/v1/categorie")
      .set("Authorization", bearers.get("volontario-abilitato")!)
      .send({ nome: `Gallina ${corsa}`, tipo: "voce_fissa", capitoloId: id.capitolo })
      .expect(201);
    await request(http)
      .post("/api/v1/categorie")
      .set("Authorization", bearers.get("volontario")!)
      .send({ nome: `Pecora ${corsa}`, tipo: "voce_fissa", capitoloId: id.capitolo })
      .expect(403);
  });

  it("il costo negativo, a zero o non intero è rifiutato", async () => {
    for (const costoListinoCentesimi of [-5, 0, 10.5]) {
      await request(http)
        .post("/api/v1/categorie")
        .set("Authorization", admin())
        .send({ nome: `Negativo ${corsa}`, tipo: "voce_fissa", costoListinoCentesimi, capitoloId: id.capitolo })
        .expect(400);
    }
  });

  it("i capitoli li legge chi gestisce le categorie, solo con id e nome", async () => {
    for (const nome of ["admin", "volontario-abilitato"]) {
      const { body } = await request(http).get("/api/v1/capitoli").set("Authorization", bearers.get(nome)!).expect(200);
      expect(body).toContainEqual({ id: id.capitolo, nome: `Animali ${corsa}` });
    }
    for (const nome of ["volontario", "ospite"]) {
      await request(http).get("/api/v1/capitoli").set("Authorization", bearers.get(nome)!).expect(403);
    }
    await request(http).get("/api/v1/capitoli").expect(401);
  });

  it("un'installazione nuova ha già i sei capitoli del PRD (FR-INT-02)", async () => {
    const { body } = await request(http).get("/api/v1/capitoli").set("Authorization", admin()).expect(200);
    const nomi = body.map((c: { nome: string }) => c.nome);
    expect(nomi).toEqual(
      expect.arrayContaining(["Adozioni scolastiche", "Casa struttura", "Aiuto famiglie in difficoltà", "Cure ospedaliere", "Gestione casa famiglia Effatà", "Cassa sostegno Effatà"]),
    );
  });

  it("un capitolo che non esiste è rifiutato", async () => {
    await request(http)
      .post("/api/v1/categorie")
      .set("Authorization", admin())
      .send({ nome: `Senza ${corsa}`, tipo: "voce_fissa", capitoloId: "00000000-0000-4000-8000-000000000000" })
      .expect(400);
  });

  it("un nome doppio dà 409", async () => {
    await nuovaCategoria("Doppia");
    await request(http)
      .post("/api/v1/categorie")
      .set("Authorization", admin())
      .send({ nome: `Doppia ${corsa}`, tipo: "voce_fissa", capitoloId: id.capitolo })
      .expect(409);
  });

  it("la vetrina non mostra le categorie nascoste agli ospiti, ma l'amministratore e il volontario abilitato sì", async () => {
    const nascosta = await nuovaCategoria("Nascosta", { inVetrina: false });
    const ospite = await request(http).get("/api/v1/categorie").set("Authorization", bearers.get("ospite")!).expect(200);
    expect(ospite.body.map((c: { id: string }) => c.id)).not.toContain(nascosta.id);
    const adminSenza = await request(http).get("/api/v1/categorie").set("Authorization", admin()).expect(200);
    expect(adminSenza.body.map((c: { id: string }) => c.id)).not.toContain(nascosta.id);
    const adminCon = await request(http).get("/api/v1/categorie?nascoste=true").set("Authorization", admin()).expect(200);
    expect(adminCon.body.map((c: { id: string }) => c.id)).toContain(nascosta.id);
    const abilitatoCon = await request(http)
      .get("/api/v1/categorie?nascoste=true")
      .set("Authorization", bearers.get("volontario-abilitato")!)
      .expect(200);
    expect(abilitatoCon.body.map((c: { id: string }) => c.id)).toContain(nascosta.id);
    const volontarioCon = await request(http)
      .get("/api/v1/categorie?nascoste=true")
      .set("Authorization", bearers.get("volontario")!)
      .expect(200);
    expect(volontarioCon.body.map((c: { id: string }) => c.id)).not.toContain(nascosta.id);
  });

  it("una modifica registra solo i campi cambiati, con valore precedente e nuovo", async () => {
    const cat = await nuovaCategoria("Cambio", { costoListinoCentesimi: 1000 });
    await request(http)
      .patch(`/api/v1/categorie/${cat.id}`)
      .set("Authorization", admin())
      .send({ costoListinoCentesimi: 1500 })
      .expect(200);
    const voci = await prisma.registroModifiche.findMany({ where: { tabella: "categoria", record_id: cat.id, campo: "costo_listino_centesimi" } });
    expect(voci).toHaveLength(1);
    expect(voci[0].valore_precedente).toBe("1000");
    expect(voci[0].valore_nuovo).toBe("1500");
    expect(voci[0].utente_id).toBe(id.admin);
    const altri = await prisma.registroModifiche.count({ where: { tabella: "categoria", record_id: cat.id, campo: "nome" } });
    expect(altri).toBe(0);
  });

  it("nascondere una categoria la toglie dalla vetrina ma la lascia nel database", async () => {
    const cat = await nuovaCategoria("DaNascondere");
    await request(http).patch(`/api/v1/categorie/${cat.id}`).set("Authorization", admin()).send({ inVetrina: false }).expect(200);
    const ospite = await request(http).get("/api/v1/categorie").set("Authorization", bearers.get("ospite")!).expect(200);
    expect(ospite.body.map((c: { id: string }) => c.id)).not.toContain(cat.id);
    expect(await prisma.categoria.findUnique({ where: { id: cat.id } })).not.toBeNull();
  });

  it("cancella una categoria mai usata; una già usata da una richiesta no, la si può solo nascondere", async () => {
    const libera = await nuovaCategoria("Libera");
    await request(http).delete(`/api/v1/categorie/${libera.id}`).set("Authorization", admin()).expect(204);
    const tolta = await prisma.registroModifiche.findFirstOrThrow({ where: { record_id: libera.id, campo: "eliminazione" } });
    expect(tolta.valore_precedente).toBe(libera.nome);
    expect(await prisma.categoria.findUnique({ where: { id: libera.id } })).toBeNull();

    const usata = await nuovaCategoria("Usata");
    const { body: famiglia } = await request(http)
      .post("/api/v1/famiglie")
      .set("Authorization", admin())
      .send({ genitoreTutore: "Mariam Akello", villaggio: "Lira", distretto: "Lira" })
      .expect(201);
    await prisma.richiesta.create({
      data: { categoria_id: usata.id, famiglia_id: famiglia.id, titolo: "Richiesta di prova", storia: "Storia fittizia", costo_centesimi: 1000 },
    });
    await request(http).delete(`/api/v1/categorie/${usata.id}`).set("Authorization", admin()).expect(409);
    expect(await prisma.categoria.findUnique({ where: { id: usata.id } })).not.toBeNull();
  });

  it("foto, frase e in evidenza (FR-CAT-02): servono permesso e liberatoria, e la foto la vede anche l'ospite", async () => {
    const jpg = (coda: string) => Buffer.concat([Buffer.from([0xff, 0xd8, 0xff]), Buffer.from(coda)]);
    const domani = new Date(Date.now() + 2 * 86_400_000).toISOString().slice(0, 10);
    const cat = await nuovaCategoria("Caprette", { frase: "  Latte ogni giorno.  ", inEvidenzaFinoAl: domani });
    expect(cat).toMatchObject({ frase: "Latte ogni giorno.", inEvidenzaFinoAl: domani, inEvidenza: true, fotoId: null });
    const rotta = `/api/v1/categorie/${cat.id}/foto`;
    const carica = (chi: string, contenuto: Buffer, liberatoria = "true") =>
      request(http).post(rotta).set("Authorization", bearers.get(chi)!).field("conLiberatoria", liberatoria).attach("file", contenuto, "capretta.jpg");
    await carica("volontario", jpg("x")).expect(403);
    await carica("admin", jpg("x"), "false").expect(400);
    await carica("admin", Buffer.from("%PDF-1.4")).expect(400);
    await carica("volontario-abilitato", jpg("prima")).expect(204);

    const leggi = async () => (await request(http).get("/api/v1/categorie").set("Authorization", bearers.get("ospite")!).expect(200)).body.find((c: { id: string }) => c.id === cat.id);
    const prima = (await leggi()).fotoId;
    const link = await request(http).get(`/api/v1/media/${prima}`).set("Authorization", bearers.get("ospite")!).expect(200);
    const file = await request(http).get(link.body.url).expect(200);
    expect(file.body.equals(jpg("prima"))).toBe(true);

    await carica("admin", jpg("seconda")).expect(204);
    expect((await leggi()).fotoId).not.toBe(prima);
    await request(http).get(`/api/v1/media/${prima}`).set("Authorization", bearers.get("ospite")!).expect(404);
    await request(http).delete(rotta).set("Authorization", admin()).expect(204);
    expect((await leggi()).fotoId).toBeNull();

    const { body } = await request(http).patch(`/api/v1/categorie/${cat.id}`).set("Authorization", admin()).send({ frase: null, inEvidenzaFinoAl: "2026-01-01" }).expect(200);
    expect(body).toMatchObject({ frase: null, inEvidenza: false });
    await request(http).patch(`/api/v1/categorie/${cat.id}`).set("Authorization", admin()).send({ inEvidenzaFinoAl: "domani" }).expect(400);
  });

  it("la checklist: si aggiunge una voce e si cambia l'ordine, con il registro e la lettura per tutti", async () => {
    const cat = await nuovaCategoria("Materassi");
    const { body: voce } = await request(http)
      .post(`/api/v1/categorie/${cat.id}/voci-checklist`)
      .set("Authorization", bearers.get("volontario-abilitato")!)
      .send({ nome: "Foto della consegna", ordine: 1 })
      .expect(201);
    await request(http)
      .patch(`/api/v1/categorie/${cat.id}/voci-checklist/${voce.id}`)
      .set("Authorization", admin())
      .send({ ordine: 2 })
      .expect(200);
    const registro = await prisma.registroModifiche.findMany({ where: { tabella: "voce_checklist", record_id: voce.id } });
    expect(registro.map((r) => r.campo).sort()).toEqual(["creazione", "ordine"]);

    const { body: senzaPermesso } = await request(http)
      .get("/api/v1/categorie")
      .set("Authorization", admin())
      .expect(200);
    const trovata = senzaPermesso.find((c: { id: string }) => c.id === cat.id);
    expect(trovata.vociChecklist).toHaveLength(1);
    expect(trovata.vociChecklist[0].ordine).toBe(2);

    // Tolta la voce, nel registro resta il suo nome (FR-IMP-01).
    const rotta = `/api/v1/categorie/${cat.id}/voci-checklist/${voce.id}`;
    await request(http).delete(rotta).set("Authorization", bearers.get("volontario")!).expect(403);
    await request(http).delete(rotta).set("Authorization", admin()).expect(204);
    const tolta = await prisma.registroModifiche.findFirstOrThrow({ where: { record_id: voce.id, campo: "eliminazione" } });
    expect(tolta.valore_precedente).toBe("Foto della consegna");
  });
});
