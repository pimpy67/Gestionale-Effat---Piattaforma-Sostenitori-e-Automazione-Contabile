import { Module } from "@nestjs/common";
import { RepositoryVista } from "./dati/repository-vista";
import { ScadenzeController, VistaInsiemeController } from "./presentazione/vista-insieme.controller";

// Scadenze e vista d'insieme con numeri, elenchi e file CSV (AMM-07, FR-DASH-01, FR-REP-01).
@Module({ controllers: [VistaInsiemeController, ScadenzeController], providers: [RepositoryVista] })
export class VistaInsiemeModule {}
