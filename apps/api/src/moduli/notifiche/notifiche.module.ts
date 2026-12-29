import { Module } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { CifraturaSegreti } from "../../comune/sicurezza/cifratura-segreti";
import { InvioEmail, Postino } from "./applicazione/invio-email";
import { LavoroEmail } from "./applicazione/lavoro-email";
import { ServizioEmail } from "./applicazione/servizio-email";
import { RepositoryPreferenze } from "./dati/repository-preferenze";
import { RepositoryEmail } from "./dati/repository-email";
import { sceltaPostino } from "./infrastruttura/scelta-postino";

const cifraturaEmail = (config: ConfigService) =>
  // Il prefisso dà alle email una chiave diversa da quella dei codici a tempo.
  new CifraturaSegreti(`email:${config.getOrThrow<string>("TOTP_CHIAVE")}`);

// Modulo notifiche (cap. 14.1). Per cambiare fornitore basta un altro Postino (cap. 10.3).
@Module({
  providers: [RepositoryPreferenze, 
    RepositoryEmail,
    { provide: Postino, useFactory: sceltaPostino, inject: [ConfigService] },
    LavoroEmail,
    { provide: CifraturaSegreti, useFactory: cifraturaEmail, inject: [ConfigService] },
    { provide: InvioEmail, useClass: ServizioEmail },
  ],
  exports: [RepositoryPreferenze, InvioEmail, LavoroEmail, Postino],
})
export class NotificheModule {}
