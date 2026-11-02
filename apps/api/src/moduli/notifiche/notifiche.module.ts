import { Module } from "@nestjs/common";
import { InvioEmail, Postino } from "./applicazione/invio-email";
import { ServizioEmail } from "./applicazione/servizio-email";
import { RepositoryEmail } from "./dati/repository-email";
import { PostinoLog } from "./infrastruttura/postino-log";

// Modulo notifiche (cap. 14.1). Per cambiare fornitore basta un altro Postino (cap. 10.3).
@Module({
  providers: [RepositoryEmail, { provide: Postino, useClass: PostinoLog }, { provide: InvioEmail, useClass: ServizioEmail }],
  exports: [InvioEmail],
})
export class NotificheModule {}
