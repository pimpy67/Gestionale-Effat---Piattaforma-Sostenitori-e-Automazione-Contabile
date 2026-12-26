import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { opzioniConfigurazione } from "./comune/configurazione";
import { CodaModule } from "./comune/coda/coda.module";
import { DatabaseModule } from "./comune/database/database.module";
import { OrologioModule } from "./comune/orologio/orologio";
import { ImpostazioniAccessi } from "./moduli/accessi/applicazione/impostazioni-accessi";
import { PromemoriaOspiti } from "./moduli/accessi/applicazione/promemoria-ospiti";
import { RepositoryOspiti } from "./moduli/accessi/dati/repository-ospiti";
import { NotificheModule } from "./moduli/notifiche/notifiche.module";

// Modulo del worker: lavori lenti e pianificati (cap. 10.2), senza API HTTP.
// Oggi consegna le email e manda i promemoria agli ospiti; qui arriveranno le foto, i PDF e i lavori notturni.
// Degli accessi prende solo quello che serve: AccessiModule porterebbe le rotte e le guardie dell'API.
@Module({
  imports: [ConfigModule.forRoot(opzioniConfigurazione), DatabaseModule, CodaModule, OrologioModule, NotificheModule],
  providers: [ImpostazioniAccessi, RepositoryOspiti, PromemoriaOspiti],
})
export class WorkerModule {}
