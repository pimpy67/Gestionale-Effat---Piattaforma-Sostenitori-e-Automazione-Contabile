import { Module } from "@nestjs/common";
import { ArchivioModule } from "../../comune/archivio/archivio.module";
import { NotificheModule } from "../notifiche/notifiche.module";
import { RichiesteModule } from "../richieste/richieste.module";
import { ImpostazioniDonazioni } from "./applicazione/impostazioni-donazioni";
import { ServizioAdozioni } from "./applicazione/servizio-adozioni";
import { ServizioCrediti } from "./applicazione/servizio-crediti";
import { ServizioDatiFiscali } from "./applicazione/servizio-dati-fiscali";
import { ServizioDonazioni } from "./applicazione/servizio-donazioni";
import { RepositoryAdozioni } from "./dati/repository-adozioni";
import { RepositoryCrediti } from "./dati/repository-crediti";
import { RepositoryRiepilogo } from "./dati/repository-riepilogo";
import { RepositoryDonazioni } from "./dati/repository-donazioni";
import { RepositorySostenitori } from "./dati/repository-sostenitori";
import { DonazioniController } from "./presentazione/donazioni.controller";
import { GestioneSostegniController, SostegniController } from "./presentazione/sostegni.controller";

// Donazioni, quietanze, credito solidale e adozioni (SOS-02, SOS-05..08, AMM-03).
@Module({
  imports: [ArchivioModule, NotificheModule, RichiesteModule],
  controllers: [DonazioniController, SostegniController, GestioneSostegniController],
  providers: [ServizioDonazioni, ServizioDatiFiscali, RepositoryDonazioni, RepositorySostenitori, ImpostazioniDonazioni, ServizioAdozioni, ServizioCrediti, RepositoryAdozioni, RepositoryCrediti, RepositoryRiepilogo],
})
export class DonazioniModule {}
