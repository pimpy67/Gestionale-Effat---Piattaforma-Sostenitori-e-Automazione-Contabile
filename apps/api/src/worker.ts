import "reflect-metadata";
import { Logger } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { PromemoriaOspiti } from "./moduli/accessi/applicazione/promemoria-ospiti";
import { CopiaNotturna } from "./moduli/copie/copia-notturna";
import { PromemoriaImpegni } from "./moduli/donazioni/applicazione/promemoria-impegni";
import { ServizioAdozioni } from "./moduli/donazioni/applicazione/servizio-adozioni";
import { ServizioCarta } from "./moduli/donazioni/applicazione/servizio-carta";
import { ServizioCrediti } from "./moduli/donazioni/applicazione/servizio-crediti";
import { PreseInCarico } from "./moduli/interventi/applicazione/prese-in-carico";
import { LavoroEmail } from "./moduli/notifiche/applicazione/lavoro-email";
import { RiepilogoBozze } from "./moduli/richieste/applicazione/riepilogo-bozze";
import { PuliziaDati } from "./moduli/pulizia/pulizia-dati";
import { ControlloServer } from "./moduli/server/controllo-server";
import { WorkerModule } from "./worker.module";

// Avvio del worker (cap. 14.1): stesso codice dell'API, processo separato.
async function avvia(): Promise<void> {
  const app = await NestFactory.createApplicationContext(WorkerModule);
  app.enableShutdownHooks();
  await app.get(LavoroEmail).avvia();
  await app.get(PromemoriaOspiti).avvia();
  await app.get(PromemoriaImpegni).avvia();
  await app.get(ServizioCrediti).avvia();
  await app.get(ServizioAdozioni).avvia();
  await app.get(ServizioCarta).avvia();
  await app.get(PreseInCarico).avvia();
  await app.get(RiepilogoBozze).avvia();
  await app.get(PuliziaDati).avvia();
  await app.get(CopiaNotturna).avvia();
  await app.get(ControlloServer).avvia();
  Logger.log("Worker avviato: consegna le email in coda e manda i promemoria a ospiti e donatori.", "Worker");
}

void avvia();
