import { Module } from "@nestjs/common";
import { ServizioRichieste } from "./applicazione/servizio-richieste";
import { RepositoryRichieste } from "./dati/repository-richieste";
import { RichiesteController } from "./presentazione/richieste.controller";

// Richieste personali di sostegno (AMM-01, FR-CAT-01).
@Module({
  controllers: [RichiesteController],
  providers: [ServizioRichieste, RepositoryRichieste],
})
export class RichiesteModule {}
