import { Module } from "@nestjs/common";
import { ServizioCarrello } from "./applicazione/servizio-carrello";
import { ServizioRichieste } from "./applicazione/servizio-richieste";
import { RepositoryCarrello } from "./dati/repository-carrello";
import { RepositoryRichieste } from "./dati/repository-richieste";
import { RepositoryVetrina } from "./dati/repository-vetrina";
import { CarrelloController } from "./presentazione/carrello.controller";
import { VetrinaController } from "./presentazione/vetrina.controller";
import { RichiesteController } from "./presentazione/richieste.controller";

// Richieste personali di sostegno, vetrina, carrello e preferiti (AMM-01, SOS-03, FR-CAT-01).
@Module({
  // La vetrina per prima, altrimenti /richieste/vetrina verrebbe letta come /richieste/{id}.
  controllers: [VetrinaController, RichiesteController, CarrelloController],
  providers: [ServizioRichieste, RepositoryRichieste, RepositoryVetrina, ServizioCarrello, RepositoryCarrello],
  exports: [RepositoryCarrello],
})
export class RichiesteModule {}
