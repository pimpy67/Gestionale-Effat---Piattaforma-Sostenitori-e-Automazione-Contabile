import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import type { Prisma } from "@prisma/client";
import { PgBoss } from "pg-boss";

const UN_MINUTO = 60;
const UN_ORA = 60 * UN_MINUTO;

// Coda dei lavori in background (cap. 9 e 14.2): pg-boss, nello schema "pgboss" dello stesso
// database. Le sue tabelle le crea e le aggiorna pg-boss all'avvio, non le migrazioni di Prisma.
@Injectable()
export class CodaLavori implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger("Coda");
  private boss: PgBoss;
  private readonly pronte = new Map<string, Promise<void>>();

  constructor(private readonly config: ConfigService) {}

  async onModuleInit(): Promise<void> {
    this.boss = new PgBoss({
      connectionString: this.config.getOrThrow<string>("DATABASE_URL"),
      schema: "pgboss",
      max: 3, // connessioni: il server è piccolo (cap. 9)
    });
    this.boss.on("error", (errore) => this.logger.error("Errore della coda", errore instanceof Error ? errore.stack : undefined));
    await this.boss.start();
  }

  // Allo spegnimento si finiscono i lavori già iniziati; quelli interrotti ripartono da soli.
  async onModuleDestroy(): Promise<void> {
    await this.boss?.stop({ graceful: true, timeout: 12_000 });
  }

  // Mette un lavoro in coda nella stessa transazione del dato che lo genera: se la transazione
  // si annulla, si annulla anche il lavoro (cap. 14.2).
  async accoda(tx: Prisma.TransactionClient, coda: string, dati: object, traSecondi = 0): Promise<void> {
    await this.prepara(coda);
    await this.boss.send(coda, dati, {
      startAfter: traSecondi,
      db: { executeSql: async (testo: string, valori: unknown[] = []) => ({ rows: await tx.$queryRawUnsafe<unknown[]>(testo, ...valori) }) },
    });
  }

  // Esegue i lavori di una coda, uno alla volta.
  async esegui<T extends object>(coda: string, lavoro: (dati: T) => Promise<void>): Promise<void> {
    await this.prepara(coda);
    await this.boss.work<T>(coda, { pollingIntervalSeconds: 1 }, async ([{ data }]) => lavoro(data));
  }

  // Un lavoro a orari fissi (cap. 10.2), con l'ora italiana. Ripianificarlo a ogni avvio aggiorna l'orario, non lo raddoppia.
  async pianifica(coda: string, cron: string, lavoro: () => Promise<unknown>): Promise<void> {
    await this.prepara(coda);
    await this.boss.schedule(coda, cron, null, { tz: "Europe/Rome" });
    await this.boss.work(coda, async () => {
      await lavoro();
    });
  }

  // Controllo di salute (cap. 16): fallisce se la coda non risponde.
  async controlla(): Promise<void> {
    await this.boss.getQueues();
  }

  private prepara(coda: string): Promise<void> {
    let pronta = this.pronte.get(coda);
    if (!pronta) {
      pronta = this.boss
        .createQueue(coda, {
          // Solo per i lavori interrotti da un guasto: i nuovi tentativi previsti li decide chi esegue il lavoro.
          expireInSeconds: UN_MINUTO,
          retryLimit: 5,
          retryDelay: UN_MINUTO,
          deleteAfterSeconds: UN_ORA, // un lavoro finito non serve più
        })
        .catch((errore) => {
          this.pronte.delete(coda); // al prossimo lavoro si riprova
          throw errore;
        });
      this.pronte.set(coda, pronta);
    }
    return pronta;
  }
}
