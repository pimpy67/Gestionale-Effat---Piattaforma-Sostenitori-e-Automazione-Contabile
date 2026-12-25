import { Module } from "@nestjs/common";
import { ArchivioModule } from "../../comune/archivio/archivio.module";
import { ServizioFamiglie } from "./applicazione/servizio-famiglie";
import { RepositoryFamiglie } from "./dati/repository-famiglie";
import { FamiglieController } from "./presentazione/famiglie.controller";

// Famiglie, bambini e moduli di consenso (cap. 13, FR-CON-01, FR-COD-01).
@Module({
  imports: [ArchivioModule],
  controllers: [FamiglieController],
  providers: [ServizioFamiglie, RepositoryFamiglie],
})
export class FamiglieModule {}
