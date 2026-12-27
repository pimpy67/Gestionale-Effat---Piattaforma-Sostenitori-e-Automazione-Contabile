import { Module } from "@nestjs/common";
import { ArchivioModule } from "../../comune/archivio/archivio.module";
import { NotificheModule } from "../notifiche/notifiche.module";
import { RichiesteModule } from "../richieste/richieste.module";
import { ImpostazioniDonazioni } from "./applicazione/impostazioni-donazioni";
import { ServizioDatiFiscali } from "./applicazione/servizio-dati-fiscali";
import { ServizioDonazioni } from "./applicazione/servizio-donazioni";
import { RepositoryDonazioni } from "./dati/repository-donazioni";
import { RepositorySostenitori } from "./dati/repository-sostenitori";
import { DonazioniController } from "./presentazione/donazioni.controller";

// Donazioni, quietanze e credito solidale (SOS-02, SOS-05, FR-CAR-01, FR-CAR-02).
@Module({
  imports: [ArchivioModule, NotificheModule, RichiesteModule],
  controllers: [DonazioniController],
  providers: [ServizioDonazioni, ServizioDatiFiscali, RepositoryDonazioni, RepositorySostenitori, ImpostazioniDonazioni],
})
export class DonazioniModule {}
