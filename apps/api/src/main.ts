import "reflect-metadata";
import { Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { NestFactory } from "@nestjs/core";
import type { NestExpressApplication } from "@nestjs/platform-express";
import { SwaggerModule } from "@nestjs/swagger";
import { AppModule } from "./app.module";
import { configuraApp, PREFISSO_API } from "./comune/configura-app";
import { documentoOpenApi } from "./comune/openapi";
import { LavoroEmail } from "./moduli/notifiche/applicazione/lavoro-email";

// Avvio dell'API (cap. 14.1).
async function avvia(): Promise<void> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, { rawBody: true }); // la firma di Stripe si verifica sul corpo originale
  configuraApp(app);
  app.enableShutdownHooks(); // a ogni rilascio si chiudono bene coda e database

  const config = app.get(ConfigService);
  const produzione = config.get("NODE_ENV") === "production";

  // In produzione le richieste arrivano da Traefik (cap. 9): l'indirizzo IP vero è nell'intestazione
  // X-Forwarded-For, e serve ai limiti sui tentativi per indirizzo IP (cap. 13.1).
  if (produzione) app.set("trust proxy", 1);

  // OpenAPI generata dal codice (NFR-12). In produzione sarà visibile solo agli
  // amministratori (cap. 11.4): finché l'accesso non esiste, lì resta spenta.
  if (!produzione) {
    SwaggerModule.setup(`${PREFISSO_API}/docs`, app, documentoOpenApi(app));
  }

  const porta = Number(config.get("PORT") ?? 3000);
  await app.listen(porta); // avvia anche la coda, che serve qui sotto

  // Sul server le email le consegna il worker. In sviluppo le consegna anche l'API: basta avviare quella.
  if (!produzione) await app.get(LavoroEmail).avvia();
  Logger.log(`API in ascolto su http://localhost:${porta}/${PREFISSO_API}`, "Avvio");
}

void avvia();
