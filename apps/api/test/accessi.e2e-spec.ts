import { randomBytes } from "node:crypto";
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

// Richiede un PostgreSQL raggiungibile con DATABASE_URL e le migrazioni applicate.
// Le email non partono: le raccoglie il postino finto (la coda ha i suoi test in email.e2e-spec.ts). Le password violate sono finte, per non andare su internet.

class PostinoFinto extends InvioEmail {
  readonly consegnate: EmailDaInviare[] = [];
  async invia(email: EmailDaInviare): Promise<void> {
    this.consegnate.push(email);
  }
  ultima(indirizzo: string, modello?: string): EmailDaInviare | undefined {
    return [...this.consegnate].reverse().find((e) => e.indirizzo === indirizzo && (!modello || e.modello === modello));
  }
  token(indirizzo: string, modello: string): string {
    const email = this.ultima(indirizzo, modello);
    const trovato = email?.testo.match(/[?&]token=([^\s&]+)/);
    if (!trovato) throw new Error(`Nessun link "${modello}" per ${indirizzo}`);
    return decodeURIComponent(trovato[1]);
  }
}

const PASSWORD = "una-frase-lunga-e-sicura";
const VIOLATA = "password-violata-di-prova";
const corsa = randomBytes(4).toString("hex");
const indirizzo = (nome: string) => `${nome}.${corsa}@esempio.invalid`;

function cookieRinnovo(risposta: request.Response): string {
  const intestazioni = ([] as string[]).concat(risposta.headers["set-cookie"] ?? []);
  const cookie = intestazioni.find((c) => c.startsWith("effata_rinnovo="));
  if (!cookie) throw new Error("Cookie di rinnovo assente");
  return cookie.split(";")[0];
}

describe("Accessi (end-to-end, PRD cap. 13.1)", () => {
  let app: INestApplication;
  let http: ReturnType<INestApplication["getHttpServer"]>;
  let prisma: PrismaService;
  const postino = new PostinoFinto();

  beforeAll(async () => {
    process.env.LIMITE_TENTATIVI_IP = "1000";
    process.env.LIMITE_TENTATIVI_EMAIL = "1000";
    const modulo = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(InvioEmail)
      .useValue(postino)
      .overrideProvider(ElencoPasswordViolate)
      .useValue({ contiene: async (password: string) => password === VIOLATA })
      .compile();
    app = modulo.createNestApplication();
    configuraApp(app);
    await app.init();
    http = app.getHttpServer();
    prisma = app.get(PrismaService);
  });

  afterAll(async () => {
    await app.close();
  });

  async function registraEConferma(nome: string): Promise<{ email: string; tokenAccesso: string; cookie: string; id: string }> {
    const email = indirizzo(nome);
    await request(http)
      .post("/api/v1/auth/registrazione")
      .send({ nome: "Prova", cognome: nome, email, password: PASSWORD, presaVisioneInformativa: true })
      .expect(202);
    const conferma = await request(http).post("/api/v1/auth/conferma-email").send({ token: postino.token(email, "conferma-email") }).expect(200);
    const utente = await prisma.utente.findUniqueOrThrow({ where: { email } });
    return { email, tokenAccesso: conferma.body.tokenAccesso, cookie: cookieRinnovo(conferma), id: utente.id };
  }

  async function creaAmministratore(nome: string): Promise<{ email: string; id: string }> {
    const email = indirizzo(nome);
    const utente = await prisma.utente.create({
      data: {
        nome: "Anna",
        cognome: nome,
        email,
        email_confermata_il: new Date(),
        hash_password: await new CifraturaArgon2().calcola(PASSWORD),
        ruoli: { create: [{ ruolo: "amministratore" }] },
      },
    });
    return { email, id: utente.id };
  }

  // Accesso completo di un amministratore: attiva la verifica in due passaggi al primo accesso.
  async function accediComeAmministratore(email: string): Promise<string> {
    const primo = await request(http).post("/api/v1/auth/accesso").send({ email, password: PASSWORD }).expect(200);
    if (primo.body.passaggio === "attivazione") {
      const { body } = await request(http).post("/api/v1/auth/due-passaggi/attivazione").send({ tokenVerifica: primo.body.tokenVerifica }).expect(200);
      const fine = await request(http)
        .post("/api/v1/auth/due-passaggi/conferma")
        .send({ tokenVerifica: primo.body.tokenVerifica, codice: codiceTotp(body.segreto, new Date()) })
        .expect(200);
      segreti.set(email, body.segreto);
      return fine.body.tokenAccesso;
    }
    const fine = await request(http)
      .post("/api/v1/auth/due-passaggi/verifica")
      .send({ tokenVerifica: primo.body.tokenVerifica, codice: codiceTotp(segreti.get(email)!, new Date()) })
      .expect(200);
    return fine.body.tokenAccesso;
  }
  const segreti = new Map<string, string>();

  describe("registrazione (SOS-01, FR-REG-01)", () => {
    it("registra, chiede la conferma dell'email e poi entra come simpatizzante", async () => {
      const email = indirizzo("laura");
      const registrazione = await request(http)
        .post("/api/v1/auth/registrazione")
        .send({ nome: "Laura", cognome: "Prova", email: email.toUpperCase(), password: PASSWORD, presaVisioneInformativa: true, consensoNewsletter: true })
        .expect(202);
      expect(registrazione.body.messaggio).toContain("Controlla la tua email");

      // Prima della conferma non si entra.
      await request(http).post("/api/v1/auth/accesso").send({ email, password: PASSWORD }).expect(403);

      const conferma = await request(http).post("/api/v1/auth/conferma-email").send({ token: postino.token(email, "conferma-email") }).expect(200);
      expect(conferma.body.tokenAccesso).toEqual(expect.any(String));
      const cookie = ([] as string[]).concat(conferma.headers["set-cookie"]).find((c) => c.startsWith("effata_rinnovo="))!;
      expect(cookie).toMatch(/HttpOnly/i);
      expect(cookie).toMatch(/Secure/i);
      expect(cookie).toMatch(/SameSite=Strict/i);
      expect(cookie).toMatch(/Path=\/api\/v1\/auth/);

      const profilo = await request(http).get("/api/v1/me").set("Authorization", `Bearer ${conferma.body.tokenAccesso}`).expect(200);
      expect(profilo.body).toMatchObject({ tipo: "utente", email, nome: "Laura", ruoli: ["simpatizzante"], permessi: [] });

      const consensi = await prisma.consenso.findMany({ where: { utente: { email } } });
      expect(consensi.map((c) => c.tipo).sort()).toEqual(["informativa_privacy", "newsletter"]);

      // Il link di conferma si usa una volta sola.
      await request(http).post("/api/v1/auth/conferma-email").send({ token: postino.token(email, "conferma-email") }).expect(400);
    });

    it("partito da una richiesta, il link di conferma lo riporta lì, anche quello nuovo (AC-02)", async () => {
      const email = indirizzo("ritorno");
      const registra = (richiesta: string) => request(http).post("/api/v1/auth/registrazione").send({ nome: "Ada", cognome: "Prova", email, password: PASSWORD, presaVisioneInformativa: true, richiesta });
      await registra("../amministrazione").expect(400); // solo un codice, mai un indirizzo
      await registra("RIC-0042").expect(202);
      expect(postino.ultima(email, "conferma-email")!.testo).toMatch(/\/conferma-email\?token=[^\s&]+&richiesta=RIC-0042\s/);
      await request(http).post("/api/v1/auth/conferma-email/nuovo-invio").send({ email, richiesta: "RIC-0043" }).expect(202);
      expect(postino.ultima(email, "conferma-email")!.testo).toMatch(/&richiesta=RIC-0043\s/);
      await request(http).post("/api/v1/auth/conferma-email").send({ token: postino.token(email, "conferma-email") }).expect(200);
      await registra("RIC-0042").expect(202); // già registrata: il link per accedere riporta alla stessa richiesta
      expect(postino.ultima(email, "registrazione-gia-presente")!.testo).toContain("/accesso?ritorno=/vetrina/RIC-0042");
    });

    it("senza la presa visione dell'informativa non registra (AC-03)", async () => {
      const risposta = await request(http)
        .post("/api/v1/auth/registrazione")
        .send({ nome: "Mario", cognome: "Prova", email: indirizzo("mario"), password: PASSWORD })
        .expect(400);
      expect(risposta.body.errors).toEqual([expect.objectContaining({ campo: "presaVisioneInformativa" })]);
    });

    it("rifiuta password corte o violate con un errore chiaro (AC-04)", async () => {
      const corta = await request(http)
        .post("/api/v1/auth/registrazione")
        .send({ nome: "A", cognome: "B", email: indirizzo("corta"), password: "breve", presaVisioneInformativa: true })
        .expect(400);
      expect(corta.body.errors[0]).toMatchObject({ campo: "password" });
      const violata = await request(http)
        .post("/api/v1/auth/registrazione")
        .send({ nome: "A", cognome: "B", email: indirizzo("violata"), password: VIOLATA, presaVisioneInformativa: true })
        .expect(400);
      expect(violata.body.errors[0].messaggio).toContain("rubate");
    });

    it("con un'email già registrata risponde allo stesso modo e avvisa il titolare (AC-05)", async () => {
      const { email } = await registraEConferma("doppia");
      const risposta = await request(http)
        .post("/api/v1/auth/registrazione")
        .send({ nome: "Altro", cognome: "Nome", email, password: PASSWORD, presaVisioneInformativa: true })
        .expect(202);
      expect(risposta.body.messaggio).toContain("Controlla la tua email");
      expect(postino.ultima(email)?.modello).toBe("registrazione-gia-presente");
      expect(await prisma.utente.count({ where: { email } })).toBe(1);
    });

    it("rifiuta i campi sconosciuti, per esempio un ruolo scelto da chi si registra", async () => {
      await request(http)
        .post("/api/v1/auth/registrazione")
        .send({ nome: "A", cognome: "B", email: indirizzo("furbo"), password: PASSWORD, presaVisioneInformativa: true, ruoli: ["amministratore"] })
        .expect(400);
    });
  });

  describe("accesso e blocco (FR-SEC-01)", () => {
    it("password sbagliata ed email sconosciuta danno lo stesso messaggio", async () => {
      const { email } = await registraEConferma("errata");
      const sbagliata = await request(http).post("/api/v1/auth/accesso").send({ email, password: "non-e-questa-la-password" }).expect(401);
      const sconosciuta = await request(http).post("/api/v1/auth/accesso").send({ email: indirizzo("nessuno"), password: PASSWORD }).expect(401);
      expect(sbagliata.body.detail).toBe(sconosciuta.body.detail);
    });

    it("dopo 5 tentativi sbagliati blocca per 15 minuti, anche con la password giusta", async () => {
      const { email } = await registraEConferma("bloccata");
      for (let i = 0; i < 5; i++) {
        await request(http).post("/api/v1/auth/accesso").send({ email, password: "tentativo-sbagliato" }).expect(401);
      }
      const risposta = await request(http).post("/api/v1/auth/accesso").send({ email, password: PASSWORD }).expect(429);
      expect(risposta.headers["content-type"]).toContain("application/problem+json");
    });

    it("un simpatizzante entra subito, senza codice", async () => {
      const { email } = await registraEConferma("subito");
      const risposta = await request(http).post("/api/v1/auth/accesso").send({ email, password: PASSWORD }).expect(200);
      expect(risposta.body.passaggio).toBe("completato");
      expect(risposta.body.tokenAccesso).toEqual(expect.any(String));
    });
  });

  describe("sessioni (cap. 13.1)", () => {
    it("il rinnovo sostituisce il token; il riuso di quello vecchio chiude tutte le sessioni", async () => {
      const { cookie } = await registraEConferma("rinnovo");
      const primo = await request(http).post("/api/v1/auth/rinnovo").set("Cookie", cookie).expect(200);
      const nuovo = cookieRinnovo(primo);
      expect(nuovo).not.toBe(cookie);

      await request(http).post("/api/v1/auth/rinnovo").set("Cookie", cookie).expect(401); // riuso: furto
      await request(http).post("/api/v1/auth/rinnovo").set("Cookie", nuovo).expect(401); // chiuse tutte
    });

    it("dopo l'uscita il token di rinnovo non vale più", async () => {
      const { cookie } = await registraEConferma("uscita");
      await request(http).post("/api/v1/auth/uscita").set("Cookie", cookie).expect(204);
      await request(http).post("/api/v1/auth/rinnovo").set("Cookie", cookie).expect(401);
    });

    it("senza token le route protette rispondono 401; con un token non valido anche", async () => {
      await request(http).get("/api/v1/me").expect(401);
      await request(http).get("/api/v1/me").set("Authorization", "Bearer non-valido").expect(401);
    });
  });

  describe("limiti ai tentativi (cap. 13.1)", () => {
    it("il limite per email vale per l'accesso, non per il rinnovo automatico della sessione", async () => {
      const prima = process.env.LIMITE_TENTATIVI_EMAIL;
      process.env.LIMITE_TENTATIVI_EMAIL = "2";
      const modulo = await Test.createTestingModule({ imports: [AppModule] }).overrideProvider(InvioEmail).useValue(postino).compile();
      process.env.LIMITE_TENTATIVI_EMAIL = prima;
      const altra = modulo.createNestApplication();
      configuraApp(altra);
      await altra.init();
      try {
        const server = altra.getHttpServer();
        const accedi = () => request(server).post("/api/v1/auth/accesso").send({ email: indirizzo("limite"), password: PASSWORD });
        for (const atteso of [401, 401, 429]) await accedi().expect(atteso);
        for (let i = 0; i < 4; i++) await request(server).post("/api/v1/auth/rinnovo").expect(401); // senza cookie: rifiutato, ma non per il limite
      } finally {
        await altra.close();
      }
    });
  });

  describe("recupero della password (FR-SEC-01)", () => {
    it("manda un link monouso; la nuova password chiude le sessioni aperte", async () => {
      const { email, cookie } = await registraEConferma("recupero");
      await request(http).post("/api/v1/auth/password/recupero").send({ email }).expect(202);
      const token = postino.token(email, "recupero-password");
      const nuova = "un-altra-frase-lunga-e-sicura";

      await request(http).post("/api/v1/auth/password/reimpostazione").send({ token, password: nuova }).expect(204);
      await request(http).post("/api/v1/auth/password/reimpostazione").send({ token, password: nuova }).expect(400);
      await request(http).post("/api/v1/auth/rinnovo").set("Cookie", cookie).expect(401);
      await request(http).post("/api/v1/auth/accesso").send({ email, password: PASSWORD }).expect(401);
      await request(http).post("/api/v1/auth/accesso").send({ email, password: nuova }).expect(200);
    });

    it("per un'email sconosciuta risponde allo stesso modo e non manda nulla", async () => {
      const email = indirizzo("sconosciuta");
      await request(http).post("/api/v1/auth/password/recupero").send({ email }).expect(202);
      expect(postino.ultima(email)).toBeUndefined();
    });
  });

  describe("ospite (FR-REG-05)", () => {
    it("entra con il link, vede il proprio profilo e, registrandosi, non rilegge l'informativa (AC-07, AC-08)", async () => {
      const email = indirizzo("ospite");
      await request(http).post("/api/v1/auth/ospite").send({ email, presaVisioneInformativa: false }).expect(400);
      await request(http).post("/api/v1/auth/ospite").send({ email, presaVisioneInformativa: true }).expect(202);
      const ingresso = await request(http).post("/api/v1/auth/ospite/accesso").send({ token: postino.token(email, "accesso-ospite") }).expect(200);
      const bearer = `Bearer ${ingresso.body.tokenAccesso}`;

      const profilo = await request(http).get("/api/v1/me").set("Authorization", bearer).expect(200);
      expect(profilo.body).toMatchObject({ tipo: "ospite", email, ruoli: ["ospite"] });
      await request(http).get("/api/v1/utenti").set("Authorization", bearer).expect(403);
      await request(http).patch("/api/v1/me").set("Authorization", bearer).send({ nome: "X" }).expect(403);

      await request(http)
        .post("/api/v1/auth/registrazione")
        .set("Authorization", bearer)
        .send({ nome: "Giulia", cognome: "Ospite", email, password: PASSWORD })
        .expect(202);
      const utente = await prisma.utente.findUniqueOrThrow({ where: { email }, include: { ospite_di_origine: true, consensi: true } });
      expect(utente.ospite_di_origine?.email).toBe(email);
      expect(utente.consensi.filter((c) => c.tipo === "informativa_privacy")).toHaveLength(1);
    });
  });

  describe("verifica in due passaggi e gestione degli utenti (AMM-08)", () => {
    it("l'amministratore attiva il codice al primo accesso e poi lo deve inserire ogni volta", async () => {
      const { email } = await creaAmministratore("admin-due-passaggi");
      const primo = await request(http).post("/api/v1/auth/accesso").send({ email, password: PASSWORD }).expect(200);
      expect(primo.body).toEqual({ passaggio: "attivazione", tokenVerifica: expect.any(String) });
      expect(primo.body.tokenAccesso).toBeUndefined();

      // Il token del primo passaggio non apre le route protette.
      await request(http).get("/api/v1/me").set("Authorization", `Bearer ${primo.body.tokenVerifica}`).expect(401);

      await accediComeAmministratore(email); // completa l'attivazione
      const secondo = await request(http).post("/api/v1/auth/accesso").send({ email, password: PASSWORD }).expect(200);
      expect(secondo.body.passaggio).toBe("codice");
      await request(http).post("/api/v1/auth/due-passaggi/verifica").send({ tokenVerifica: secondo.body.tokenVerifica, codice: "000000" }).expect(400);
      const fine = await request(http)
        .post("/api/v1/auth/due-passaggi/verifica")
        .send({ tokenVerifica: secondo.body.tokenVerifica, codice: codiceTotp(segreti.get(email)!, new Date()) })
        .expect(200);
      const profilo = await request(http).get("/api/v1/me").set("Authorization", `Bearer ${fine.body.tokenAccesso}`).expect(200);
      expect(profilo.body).toMatchObject({ ruoli: ["amministratore"], duePassaggiAttiva: true });

      const salvato = await prisma.utente.findUniqueOrThrow({ where: { email } });
      expect(salvato.totp_segreto).not.toContain(segreti.get(email)!); // cifrato
    });

    it("nomina un volontario con le sue azioni, registra la modifica e nega le route agli altri ruoli", async () => {
      const amministratore = await creaAmministratore("admin-ruoli");
      const bearerAdmin = `Bearer ${await accediComeAmministratore(amministratore.email)}`;
      const vera = await registraEConferma("vera");

      // Un simpatizzante non vede gli utenti.
      await request(http).get("/api/v1/utenti").set("Authorization", `Bearer ${vera.tokenAccesso}`).expect(403);
      await request(http).get("/api/v1/utenti").expect(401);

      const modifica = await request(http)
        .patch(`/api/v1/utenti/${vera.id}`)
        .set("Authorization", bearerAdmin)
        .send({ ruoli: ["volontario"], permessi: ["carica_prove", "aggiorna_schede"] })
        .expect(200);
      expect(modifica.body).toMatchObject({ ruoli: ["simpatizzante", "volontario"], permessi: ["aggiorna_schede", "carica_prove"] });

      // Azioni non abilitabili, come i dati sensibili, vengono rifiutate (AMM-08 AC-02).
      await request(http).patch(`/api/v1/utenti/${vera.id}`).set("Authorization", bearerAdmin).send({ permessi: ["dati_sanitari"] }).expect(400);

      const registro = await prisma.registroModifiche.findMany({ where: { record_id: vera.id }, orderBy: { campo: "asc" } });
      expect(registro.map((r) => [r.campo, r.valore_nuovo])).toEqual([
        ["permessi", "aggiorna_schede, carica_prove"],
        ["ruoli", "simpatizzante, volontario"],
      ]);

      // Ora Vera è volontaria: al prossimo accesso deve attivare la verifica in due passaggi.
      const accesso = await request(http).post("/api/v1/auth/accesso").send({ email: vera.email, password: PASSWORD }).expect(200);
      expect(accesso.body.passaggio).toBe("attivazione");

      const elenco = await request(http).get("/api/v1/utenti?pageSize=1&sort=-creatoIl").set("Authorization", bearerAdmin).expect(200);
      expect(elenco.body).toMatchObject({ page: 1, pageSize: 1, items: [expect.objectContaining({ id: expect.any(String) })] });
      expect(elenco.body.totalItems).toBeGreaterThanOrEqual(2);
      expect(elenco.body.items[0]).not.toHaveProperty("hash_password");
      await request(http).get("/api/v1/utenti?sort=hash_password").set("Authorization", bearerAdmin).expect(400);
      await request(http).get("/api/v1/utenti?pageSize=500").set("Authorization", bearerAdmin).expect(400);
      await request(http).get("/api/v1/utenti/non-un-id").set("Authorization", bearerAdmin).expect(404);
    });

    it("disattivando un account si chiudono le sessioni e non si entra più (FR-REG-02)", async () => {
      const amministratore = await creaAmministratore("admin-disattiva");
      const bearerAdmin = `Bearer ${await accediComeAmministratore(amministratore.email)}`;
      const paolo = await registraEConferma("paolo");

      await request(http).post(`/api/v1/utenti/${paolo.id}/disattivazione`).set("Authorization", bearerAdmin).expect(200);
      await request(http).post("/api/v1/auth/rinnovo").set("Cookie", paolo.cookie).expect(401);
      await request(http).post("/api/v1/auth/accesso").send({ email: paolo.email, password: PASSWORD }).expect(403);
      await request(http).post(`/api/v1/utenti/${paolo.id}/disattivazione`).set("Authorization", bearerAdmin).expect(409);

      await request(http).post(`/api/v1/utenti/${paolo.id}/riattivazione`).set("Authorization", bearerAdmin).expect(200);
      await request(http).post("/api/v1/auth/accesso").send({ email: paolo.email, password: PASSWORD }).expect(200);
    });
  });
});
