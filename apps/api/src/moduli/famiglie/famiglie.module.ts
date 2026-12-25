import { Module } from "@nestjs/common";
import { ServizioFamiglie } from "./applicazione/servizio-famiglie";
import { ArchivioScansioni } from "./dati/archivio-scansioni";
import { RepositoryFamiglie } from "./dati/repository-famiglie";
import { FamiglieController } from "./presentazione/famiglie.controller";

// Famiglie, bambini e moduli di consenso (cap. 13, FR-CON-01, FR-COD-01).
@Module({
  controllers: [FamiglieController],
  providers: [ServizioFamiglie, RepositoryFamiglie, ArchivioScansioni],
})
export class FamiglieModule {}
