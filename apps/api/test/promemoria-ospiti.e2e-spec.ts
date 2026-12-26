import { randomBytes } from "node:crypto";
import { INestApplicationContext } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { PrismaService } from "../src/comune/database/prisma.service";
import { GIORNO, ORA } from "../src/comune/orologio/orologio";
import { PromemoriaOspiti } from "../src/moduli/accessi/applicazione/promemoria-ospiti";
import { WorkerModule } from "../src/worker.module";

// Il promemoria all'ospite, nel worker vero (SOS-01 AC-07). Richiede un PostgreSQL con le migrazioni applicate.
// LavoroEmail non parte: le email restano nel registro, in coda.
describe("promemoria agli ospiti (FR-REG-05)", () => {
  let app: INestApplicationContext;
  let prisma: PrismaService;
  const corsa = randomBytes(4).toString("hex");

  beforeAll(async () => {
    const modulo = await Test.createTestingModule({ imports: [WorkerModule] }).compile();
    modulo.useLogger(false);
    app = await modulo.init();
    prisma = app.get(PrismaService);
  });
  afterAll(() => app.close());

  // "da" = da quanto tempo è cominciato l'accesso di 7 giorni.
  async function ospite(nome: string, da: number, entrato = true): Promise<string> {
    const inizio = new Date(Date.now() - da);
    const scade_il = new Date(inizio.getTime() + 7 * GIORNO);
    const { id } = await prisma.ospite.create({ data: { email: `${nome}.${corsa}@esempio.invalid`, informativa_versione: "prova", informativa_letta_il: inizio, scade_il } });
    if (entrato) await prisma.sessione.create({ data: { ospite_id: id, hash_token: `${nome}-${corsa}`, famiglia: id, scade_il } });
    return id;
  }
  const ricevuti = (id: string) => prisma.emailInviata.count({ where: { ospite_id: id, modello: "promemoria-ospite" } });

  it("lo riceve una volta sola chi è al 5° giorno, non gli altri", async () => {
    const quinto = await ospite("quinto", 5 * GIORNO + ORA);
    const altri = [
      await ospite("quarto", 5 * GIORNO - ORA),
      await ospite("scaduto", 7 * GIORNO + ORA),
      await ospite("mai-entrato", 5 * GIORNO + ORA, false), // l'email potrebbe averla scritta qualcun altro
    ];
    const registrato = await ospite("registrato", 5 * GIORNO + ORA);
    const utente = await prisma.utente.create({ data: { nome: "Laura", cognome: "Prova", email: `laura.${corsa}@esempio.invalid`, hash_password: "x" } });
    await prisma.ospite.update({ where: { id: registrato }, data: { utente_id: utente.id } });

    const promemoria = app.get(PromemoriaOspiti);
    await promemoria.manda();
    await promemoria.manda();
    expect(await ricevuti(quinto)).toBe(1);
    for (const id of [...altri, registrato]) expect(await ricevuti(id)).toBe(0);
  });

  it("chi rinnova l'accesso riceve un nuovo promemoria", async () => {
    const id = await ospite("rinnovato", 5 * GIORNO + ORA);
    await prisma.emailInviata.create({ data: { ospite_id: id, indirizzo: "x@esempio.invalid", modello: "promemoria-ospite", creato_il: new Date(Date.now() - 7 * GIORNO) } });
    await app.get(PromemoriaOspiti).manda();
    expect(await ricevuti(id)).toBe(2);
  });

  it("il lavoro è pianificato ogni ora di giorno, con l'ora italiana", async () => {
    await app.get(PromemoriaOspiti).avvia();
    const righe = await prisma.$queryRaw<object[]>`select cron, timezone from pgboss.schedule where name = 'promemoria-ospiti'`;
    expect(righe).toEqual([{ cron: "0 9-20 * * *", timezone: "Europe/Rome" }]);
  });
});
