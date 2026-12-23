import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { opzioniConfigurazione } from "./comune/configurazione";
import { CodaModule } from "./comune/coda/coda.module";
import { DatabaseModule } from "./comune/database/database.module";
import { NotificheModule } from "./moduli/notifiche/notifiche.module";

// Modulo del worker: lavori lenti e pianificati (cap. 10.2), senza API HTTP.
// Oggi consegna le email; qui arriveranno le foto, i PDF e i lavori notturni.
@Module({
  imports: [ConfigModule.forRoot(opzioniConfigurazione), DatabaseModule, CodaModule, NotificheModule],
})
export class WorkerModule {}
