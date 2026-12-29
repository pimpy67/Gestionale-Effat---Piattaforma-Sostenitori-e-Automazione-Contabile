import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { opzioniConfigurazione } from "./comune/configurazione";
import { ArchivioModule } from "./comune/archivio/archivio.module";
import { CodaModule } from "./comune/coda/coda.module";
import { DatabaseModule } from "./comune/database/database.module";
import { OrologioModule } from "./comune/orologio/orologio";
import { ImpostazioniAccessi } from "./moduli/accessi/applicazione/impostazioni-accessi";
import { PromemoriaOspiti } from "./moduli/accessi/applicazione/promemoria-ospiti";
import { RepositoryOspiti } from "./moduli/accessi/dati/repository-ospiti";
import { AvvisiPreferiti } from "./moduli/donazioni/applicazione/avvisi-preferiti";
import { ImpostazioniDonazioni } from "./moduli/donazioni/applicazione/impostazioni-donazioni";
import { Pagamenti } from "./moduli/donazioni/applicazione/pagamenti";
import { PromemoriaImpegni } from "./moduli/donazioni/applicazione/promemoria-impegni";
import { ServizioAdozioni } from "./moduli/donazioni/applicazione/servizio-adozioni";
import { ServizioCarta } from "./moduli/donazioni/applicazione/servizio-carta";
import { ServizioCrediti } from "./moduli/donazioni/applicazione/servizio-crediti";
import { RepositoryAdozioni } from "./moduli/donazioni/dati/repository-adozioni";
import { RepositoryCrediti } from "./moduli/donazioni/dati/repository-crediti";
import { RepositoryDonazioni } from "./moduli/donazioni/dati/repository-donazioni";
import { PagamentiStripe } from "./moduli/donazioni/infrastruttura/pagamenti-stripe";
import { ArchivioCopie } from "./moduli/copie/archivio-copie";
import { CopiaNotturna } from "./moduli/copie/copia-notturna";
import { ImpostazioniModule } from "./moduli/impostazioni/impostazioni.module";
import { PreseInCarico } from "./moduli/interventi/applicazione/prese-in-carico";
import { RepositoryCoseDaFare } from "./moduli/interventi/dati/repository-cose-da-fare";
import { NotificheModule } from "./moduli/notifiche/notifiche.module";
import { RiepilogoBozze } from "./moduli/richieste/applicazione/riepilogo-bozze";
import { PuliziaDati } from "./moduli/pulizia/pulizia-dati";
import { RepositoryCarrello } from "./moduli/richieste/dati/repository-carrello";
import { RepositoryRichieste } from "./moduli/richieste/dati/repository-richieste";
import { AvvisoTecnico } from "./moduli/server/avviso-tecnico";
import { ControlloServer } from "./moduli/server/controllo-server";
import { RepositoryStatoServer } from "./moduli/server/repository-stato-server";

// Modulo del worker: lavori lenti e pianificati (cap. 10.2), senza API HTTP.
// Oggi consegna le email e manda i promemoria a ospiti e donatori; qui arriveranno le foto, i PDF e i lavori notturni.
// Degli accessi prende solo quello che serve: AccessiModule porterebbe le rotte e le guardie dell'API.
@Module({
  imports: [ConfigModule.forRoot(opzioniConfigurazione), DatabaseModule, ArchivioModule, CodaModule, OrologioModule, ImpostazioniModule, NotificheModule],
  providers: [ImpostazioniAccessi, RepositoryOspiti, PromemoriaOspiti, ImpostazioniDonazioni, RepositoryDonazioni, PromemoriaImpegni, RepositoryCrediti, RepositoryCarrello, AvvisiPreferiti, ServizioCrediti, RepositoryAdozioni, ServizioAdozioni, ServizioCarta, RepositoryCoseDaFare, PreseInCarico, RepositoryRichieste, RiepilogoBozze, PuliziaDati, ArchivioCopie, CopiaNotturna, AvvisoTecnico, RepositoryStatoServer, ControlloServer, { provide: Pagamenti, useClass: PagamentiStripe }],
})
export class WorkerModule {}
