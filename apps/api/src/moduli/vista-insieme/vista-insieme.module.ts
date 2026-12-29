import { Module } from "@nestjs/common";
import { RepositoryVista } from "./dati/repository-vista";
import { VistaInsiemeController } from "./presentazione/vista-insieme.controller";

// Vista d'insieme con numeri, elenchi e file CSV (AMM-07, FR-DASH-01, FR-REP-01).
@Module({ controllers: [VistaInsiemeController], providers: [RepositoryVista] })
export class VistaInsiemeModule {}
