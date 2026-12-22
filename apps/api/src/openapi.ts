import "reflect-metadata";
import { writeFileSync } from "node:fs";
import path from "node:path";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app.module";
import { configuraApp } from "./comune/configura-app";
import { documentoOpenApi } from "./comune/openapi";

// Scrive la specifica OpenAPI in apps/api/openapi.json senza avviare l'API né collegarsi al database:
// l'app non viene inizializzata, si leggono solo controller e DTO. Da lì l'app web genera i suoi tipi.
async function genera(): Promise<void> {
  const app = await NestFactory.create(AppModule, { logger: false });
  configuraApp(app);
  const destinazione = path.resolve(__dirname, "../openapi.json");
  writeFileSync(destinazione, JSON.stringify(documentoOpenApi(app), null, 2) + "\n");
  console.log(`Specifica OpenAPI scritta in ${destinazione}`);
  process.exit(0); // nessuna connessione da chiudere: l'app non è stata inizializzata
}

void genera();
