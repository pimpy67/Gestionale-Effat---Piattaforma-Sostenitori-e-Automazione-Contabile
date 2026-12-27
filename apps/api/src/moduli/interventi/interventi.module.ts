import { Module } from "@nestjs/common";
import { ArchivioModule } from "../../comune/archivio/archivio.module";
import { ServizioInterventi } from "./applicazione/servizio-interventi";
import { RepositoryInterventi } from "./dati/repository-interventi";
import { InterventiController } from "./presentazione/interventi.controller";

// Rendicontazione: interventi, checklist e prove (VOL-01, SOS-07, FR-INT-03).
@Module({
  imports: [ArchivioModule],
  controllers: [InterventiController],
  providers: [ServizioInterventi, RepositoryInterventi],
})
export class InterventiModule {}
