import { Module } from "@nestjs/common";
import { ArchivioModule } from "../../comune/archivio/archivio.module";
import { ServizioInterventi } from "./applicazione/servizio-interventi";
import { RepositoryConsegne } from "./dati/repository-consegne";
import { RepositoryCoseDaFare } from "./dati/repository-cose-da-fare";
import { RepositoryInterventi } from "./dati/repository-interventi";
import { InterventiController } from "./presentazione/interventi.controller";
import { VolontariController } from "./presentazione/volontari.controller";

// Rendicontazione: interventi, checklist, prove, consegne e cose da fare (VOL-01, VOL-03, SOS-07, FR-INT-03, FR-INT-08).
@Module({
  imports: [ArchivioModule],
  controllers: [InterventiController, VolontariController],
  providers: [ServizioInterventi, RepositoryInterventi, RepositoryConsegne, RepositoryCoseDaFare],
  exports: [RepositoryConsegne],
})
export class InterventiModule {}
