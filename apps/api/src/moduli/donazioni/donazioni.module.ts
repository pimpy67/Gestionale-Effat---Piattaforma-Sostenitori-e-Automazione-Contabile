import { Module } from "@nestjs/common";
import { ArchivioModule } from "../../comune/archivio/archivio.module";
import { NotificheModule } from "../notifiche/notifiche.module";
import { RichiesteModule } from "../richieste/richieste.module";
import { AvvisiPreferiti } from "./applicazione/avvisi-preferiti";
import { ImpostazioniDonazioni } from "./applicazione/impostazioni-donazioni";
import { Pagamenti } from "./applicazione/pagamenti";
import { ServizioAdozioni } from "./applicazione/servizio-adozioni";
import { ServizioCarta } from "./applicazione/servizio-carta";
import { ServizioCrediti } from "./applicazione/servizio-crediti";
import { ServizioDatiFiscali } from "./applicazione/servizio-dati-fiscali";
import { ServizioDonazioni } from "./applicazione/servizio-donazioni";
import { ServizioPadrini } from "./applicazione/servizio-padrini";
import { RepositoryAdozioni } from "./dati/repository-adozioni";
import { RepositoryCrediti } from "./dati/repository-crediti";
import { RepositoryPadrini } from "./dati/repository-padrini";
import { RepositoryRiepilogo } from "./dati/repository-riepilogo";
import { RepositoryDonazioni } from "./dati/repository-donazioni";
import { RepositorySostenitori } from "./dati/repository-sostenitori";
import { PagamentiStripe } from "./infrastruttura/pagamenti-stripe";
import { DonazioniController } from "./presentazione/donazioni.controller";
import { GestioneSostegniController, SostegniController } from "./presentazione/sostegni.controller";
import { PadriniController } from "./presentazione/padrini.controller";
import { WebhookController } from "./presentazione/webhook.controller";

// Donazioni con carta e bonifico, credito solidale e adozioni (SOS-02, SOS-04..08, AMM-03).
@Module({
  imports: [ArchivioModule, NotificheModule, RichiesteModule],
  controllers: [DonazioniController, WebhookController, SostegniController, GestioneSostegniController, PadriniController],
  providers: [AvvisiPreferiti, ServizioDonazioni, ServizioCarta, { provide: Pagamenti, useClass: PagamentiStripe }, ServizioDatiFiscali, RepositoryDonazioni, RepositorySostenitori, ImpostazioniDonazioni, ServizioAdozioni, ServizioCrediti, RepositoryAdozioni, RepositoryCrediti, RepositoryRiepilogo, ServizioPadrini, RepositoryPadrini],
})
export class DonazioniModule {}
