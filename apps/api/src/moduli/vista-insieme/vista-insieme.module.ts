import { Module } from "@nestjs/common";
import { RepositoryPersone } from "./dati/repository-persone";
import { RepositoryVista } from "./dati/repository-vista";
import { PersoneController } from "./presentazione/persone.controller";
import { FlussoController, ScadenzeController, VistaInsiemeController } from "./presentazione/vista-insieme.controller";

// Ricerca, scadenze e vista d'insieme con numeri, elenchi e file CSV (AMM-07, FR-DASH-01, FR-REP-01, FR-REP-02).
@Module({ controllers: [VistaInsiemeController, ScadenzeController, FlussoController, PersoneController], providers: [RepositoryVista, RepositoryPersone] })
export class VistaInsiemeModule {}
