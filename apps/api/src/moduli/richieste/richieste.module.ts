import { Module } from "@nestjs/common";
import { ServizioRichieste } from "./applicazione/servizio-richieste";
import { RepositoryRichieste } from "./dati/repository-richieste";
import { RepositoryVetrina } from "./dati/repository-vetrina";
import { VetrinaController } from "./presentazione/vetrina.controller";
import { RichiesteController } from "./presentazione/richieste.controller";

// Richieste personali di sostegno (AMM-01, FR-CAT-01).
@Module({
  // La vetrina per prima, altrimenti /richieste/vetrina verrebbe letta come /richieste/{id}.
  controllers: [VetrinaController, RichiesteController],
  providers: [ServizioRichieste, RepositoryRichieste, RepositoryVetrina],
})
export class RichiesteModule {}
