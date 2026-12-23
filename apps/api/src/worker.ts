import "reflect-metadata";
import { Logger } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { LavoroEmail } from "./moduli/notifiche/applicazione/lavoro-email";
import { WorkerModule } from "./worker.module";

// Avvio del worker (cap. 14.1): stesso codice dell'API, processo separato.
async function avvia(): Promise<void> {
  const app = await NestFactory.createApplicationContext(WorkerModule);
  app.enableShutdownHooks();
  await app.get(LavoroEmail).avvia();
  Logger.log("Worker avviato: consegna le email in coda.", "Worker");
}

void avvia();
