import { randomBytes } from "node:crypto";
import { INestApplicationContext } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { PrismaService } from "../src/comune/database/prisma.service";
import { EmailDaInviare, InvioEmail, Postino } from "../src/moduli/notifiche/applicazione/invio-email";
import { LavoroEmail } from "../src/moduli/notifiche/applicazione/lavoro-email";
import { WorkerModule } from "../src/worker.module";

// La coda delle email su un PostgreSQL vero (cap. 13.3). Le attese di 1, 5 e 30 minuti
// si controllano nella coda e poi si saltano, anticipando il lavoro.
describe("Coda delle email (end-to-end, PRD cap. 13.3)", () => {
  let app: INestApplicationContext;
  let prisma: PrismaService;
  let guasto = false;
  const consegnate: EmailDaInviare[] = [];
  const corsa = randomBytes(4).toString("hex");
  const SEGRETO = `token=segreto-${corsa}`;

  beforeAll(async () => {
    const consegna = async (email: EmailDaInviare) => {
      if (guasto) throw new Error("Brevo ha risposto 500 (nessun codice)");
      consegnate.push(email);
    };
    const modulo = await Test.createTestingModule({ imports: [WorkerModule] }).overrideProvider(Postino).useValue({ consegna }).compile();
    modulo.useLogger(false);
    app = await modulo.init();
    prisma = app.get(PrismaService);
    // La coda è condivisa con il database di sviluppo: i lavori lasciati da prove precedenti
    // verrebbero consegnati o riprovati dal worker di questo test, e i conteggi sarebbero sbagliati.
    await prisma.$executeRaw`delete from pgboss.job where name = 'email'`;
  });
  afterAll(() => app.close());

  async function invia(nome: string): Promise<string> {
    const indirizzo = `${nome}.${corsa}@esempio.invalid`;
    const adesso = new Date();
    const ospite = await prisma.ospite.create({ data: { email: indirizzo, informativa_versione: "prova", informativa_letta_il: adesso, scade_il: adesso } });
    await app.get(InvioEmail).invia({ indirizzo, destinatario: { ospiteId: ospite.id }, modello: "prova", oggetto: "Prova", testo: `Ciao, ${SEGRETO}` });
    return (await prisma.emailInviata.findFirstOrThrow({ where: { indirizzo } })).id;
  }
  const inCoda = (id: string) =>
    prisma.$queryRaw<{ attesa: number; data: object }[]>`
      select round(extract(epoch from start_after - created_on) / 60)::int as attesa, data
      from pgboss.job where name = 'email' and data->>'id' = ${id} and state = 'created'`;
  async function aspetta(condizione: () => Promise<boolean>): Promise<void> {
    for (let i = 0; i < 100; i++) {
      if (await condizione()) return;
      await new Promise((fatto) => setTimeout(fatto, 100));
    }
    throw new Error("Tempo scaduto");
  }

  it("mette in coda l'email cifrata e non la consegna finché il lavoro non parte", async () => {
    const id = await invia("cifrata");
    const [lavoro] = await inCoda(id);
    expect(lavoro.attesa).toBe(0);
    expect(JSON.stringify(lavoro.data)).not.toMatch(/segreto|esempio\.invalid/);
    expect(consegnate).toHaveLength(0);
  });

  it("se la transazione si annulla, si annulla anche l'email", async () => {
    const adesso = new Date();
    const indirizzo = `annullata.${corsa}@esempio.invalid`;
    const ospite = await prisma.ospite.create({ data: { email: indirizzo, informativa_versione: "prova", informativa_letta_il: adesso, scade_il: adesso } });
    const prima = await prisma.$queryRaw<{ n: number }[]>`select count(*)::int as n from pgboss.job`;
    // Un destinatario inesistente viola la chiave esterna: non deve restare niente, né registro né lavoro.
    await expect(app.get(InvioEmail).invia({ indirizzo, destinatario: { ospiteId: "00000000-0000-7000-8000-000000000000" }, modello: "prova", oggetto: "o", testo: "t" })).rejects.toThrow();
    // E un errore dopo l'accodamento toglie anche il lavoro.
    const { CodaLavori } = await import("../src/comune/coda/coda-lavori");
    await expect(
      prisma.$transaction(async (tx) => {
        await app.get(CodaLavori).accoda(tx, "email", { id: ospite.id, tentativo: 1, cifrata: "" });
        throw new Error("annullata");
      }),
    ).rejects.toThrow("annullata");
    expect(await prisma.emailInviata.count({ where: { indirizzo } })).toBe(0);
    expect(await prisma.$queryRaw`select count(*)::int as n from pgboss.job`).toEqual(prima);
  });

  it("avviato il lavoro, l'email arriva e il registro la segna inviata", async () => {
    await app.get(LavoroEmail).avvia();
    const riga = await prisma.emailInviata.findFirstOrThrow({ where: { indirizzo: `cifrata.${corsa}@esempio.invalid` } });
    await aspetta(async () => (await prisma.emailInviata.findUniqueOrThrow({ where: { id: riga.id } })).stato === "inviata");
    expect(consegnate).toHaveLength(1);
    expect(consegnate[0].testo).toContain(SEGRETO);
  });

  it("se il fornitore non va, riprova dopo 1, 5 e 30 minuti e poi segnala", async () => {
    guasto = true;
    const id = await invia("guasto");
    const attese: number[] = [];
    for (let fatti = 1; fatti <= 3; fatti++) {
      await aspetta(async () => (await prisma.emailInviata.findUniqueOrThrow({ where: { id } })).tentativi === fatti);
      attese.push((await inCoda(id))[0].attesa);
      expect(await prisma.segnalazione.count({ where: { record_id: id } })).toBe(0);
      await prisma.$executeRaw`update pgboss.job set start_after = now() where name = 'email' and data->>'id' = ${id} and state = 'created'`;
    }
    expect(attese).toEqual([1, 5, 30]);
    await aspetta(async () => (await prisma.segnalazione.count({ where: { record_id: id } })) === 1);
    expect(await prisma.emailInviata.findUniqueOrThrow({ where: { id } })).toMatchObject({ stato: "errore", tentativi: 4 });
    expect(await inCoda(id)).toHaveLength(0);
  });

  it("se il fornitore riparte, il nuovo tentativo va a buon fine senza segnalazioni", async () => {
    guasto = true;
    const id = await invia("ripreso");
    await aspetta(async () => (await inCoda(id))[0]?.attesa === 1);
    guasto = false;
    await prisma.$executeRaw`update pgboss.job set start_after = now() where name = 'email' and data->>'id' = ${id} and state = 'created'`;
    await aspetta(async () => (await prisma.emailInviata.findUniqueOrThrow({ where: { id } })).stato === "inviata");
    expect(await prisma.segnalazione.count({ where: { record_id: id } })).toBe(0);
  });
});
