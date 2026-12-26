import { Module } from "@nestjs/common";
import { ArchivioModule } from "../../comune/archivio/archivio.module";
import { ServizioDatiSanitari } from "./applicazione/servizio-dati-sanitari";
import { ServizioFamiglie } from "./applicazione/servizio-famiglie";
import { RepositoryDatiSanitari } from "./dati/repository-dati-sanitari";
import { RepositoryFamiglie } from "./dati/repository-famiglie";
import { DatiSanitariController } from "./presentazione/dati-sanitari.controller";
import { FamiglieController } from "./presentazione/famiglie.controller";

// Famiglie, bambini e moduli di consenso (cap. 13, FR-CON-01, FR-COD-01).
@Module({
  imports: [ArchivioModule],
  controllers: [FamiglieController, DatiSanitariController],
  providers: [ServizioFamiglie, RepositoryFamiglie, ServizioDatiSanitari, RepositoryDatiSanitari],
})
export class FamiglieModule {}
