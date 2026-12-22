import { Module } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { InvioEmail, Postino } from "./applicazione/invio-email";
import { ServizioEmail } from "./applicazione/servizio-email";
import { RepositoryEmail } from "./dati/repository-email";
import { sceltaPostino } from "./infrastruttura/scelta-postino";

// Modulo notifiche (cap. 14.1). Per cambiare fornitore basta un altro Postino (cap. 10.3).
@Module({
  providers: [
    RepositoryEmail,
    { provide: Postino, useFactory: sceltaPostino, inject: [ConfigService] },
    { provide: InvioEmail, useClass: ServizioEmail },
  ],
  exports: [InvioEmail],
})
export class NotificheModule {}
