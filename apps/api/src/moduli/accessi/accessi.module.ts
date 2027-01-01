import { Module } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { APP_GUARD } from "@nestjs/core";
import { JwtModule } from "@nestjs/jwt";
import { ThrottlerModule } from "@nestjs/throttler";
import type { Request } from "express";
import { MINUTO } from "../../comune/orologio/orologio";
import { AutenticazioneGuard, PermessoGuard, RuoliGuard } from "../../comune/sicurezza/guardie";
import { FontePermessi } from "../../comune/sicurezza/identita";
import { NotificheModule } from "../notifiche/notifiche.module";
import { ImpostazioniAccessi } from "./applicazione/impostazioni-accessi";
import { PortaAccessi } from "./applicazione/porta-accessi";
import { CifraturaPassword, ElencoPasswordViolate } from "./applicazione/porte";
import { normalizzaEmail } from "./applicazione/segreti";
import { ServizioAccessi } from "./applicazione/servizio-accessi";
import { ServizioCambioEmail } from "./applicazione/servizio-cambio-email";
import { PrimoAmministratore } from "./applicazione/primo-amministratore";
import { ServizioPassword } from "./applicazione/servizio-password";
import { ServizioProfilo } from "./applicazione/servizio-profilo";
import { ServizioRegistrazione } from "./applicazione/servizio-registrazione";
import { ServizioSessioni } from "./applicazione/servizio-sessioni";
import { ServizioUtenti } from "./applicazione/servizio-utenti";
import { ServizioLinkVetrina } from "./applicazione/servizio-link-vetrina";
import { RepositoryLinkVetrina } from "./dati/repository-link-vetrina";
import { RepositoryOspiti } from "./dati/repository-ospiti";
import { RepositorySessioni, RepositoryTokenMonouso } from "./dati/repository-sessioni";
import { FontePermessiPrisma, RepositoryUtenti } from "./dati/repository-utenti";
import { CifraturaArgon2 } from "./infrastruttura/cifratura-argon2";
import { PasswordViolateHibp } from "./infrastruttura/password-violate-hibp";
import { AuthController } from "./presentazione/auth.controller";
import { LinkVetrinaController } from "./presentazione/link-vetrina.controller";
import { MeController } from "./presentazione/me.controller";
import { UtentiController } from "./presentazione/utenti.controller";

// Per l'email il conteggio va sull'indirizzo scritto, in minuscolo; senza email, sull'indirizzo IP.
function perEmail(richiesta: Record<string, unknown>): string {
  const corpo = (richiesta as unknown as Request).body as { email?: unknown } | undefined;
  return typeof corpo?.email === "string" ? `email:${normalizzaEmail(corpo.email)}` : `ip:${(richiesta as unknown as Request).ip}`;
}

// Modulo accessi e ruoli (cap. 10.2, 14.1). È qui che si dichiara quale implementazione
// corrisponde a ogni porta (cap. 14.2); nei test si sostituiscono con overrideProvider.
@Module({
  imports: [
    NotificheModule,
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({ secret: config.getOrThrow<string>("JWT_SEGRETO"), signOptions: { algorithm: "HS256" } }),
    }),
    // Limite ai tentativi per indirizzo IP e per email, per ogni route di /auth (cap. 13.1).
    // In memoria: basta, perché l'API gira in un solo container (cap. 16).
    ThrottlerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        throttlers: [
          { name: "ip", ttl: MINUTO, limit: Number(config.get("LIMITE_TENTATIVI_IP") ?? 20) },
          { name: "email", ttl: 15 * MINUTO, limit: Number(config.get("LIMITE_TENTATIVI_EMAIL") ?? 10), getTracker: perEmail },
        ],
        errorMessage: "Troppi tentativi. Riprova tra qualche minuto.",
      }),
    }),
  ],
  controllers: [AuthController, MeController, UtentiController, LinkVetrinaController],
  providers: [
    ImpostazioniAccessi,
    RepositoryUtenti,
    RepositorySessioni,
    RepositoryTokenMonouso,
    RepositoryOspiti,
    RepositoryLinkVetrina,
    ServizioLinkVetrina,
    PortaAccessi,
    ServizioSessioni,
    ServizioPassword,
    ServizioCambioEmail,
    PrimoAmministratore,
    ServizioRegistrazione,
    ServizioAccessi,
    ServizioProfilo,
    ServizioUtenti,
    { provide: CifraturaPassword, useClass: CifraturaArgon2 },
    { provide: ElencoPasswordViolate, useClass: PasswordViolateHibp },
    { provide: FontePermessi, useClass: FontePermessiPrisma },
    // Guardie globali, in quest'ordine: chi sei, che ruolo hai, quale azione ti è abilitata (cap. 13.2).
    { provide: APP_GUARD, useClass: AutenticazioneGuard },
    { provide: APP_GUARD, useClass: RuoliGuard },
    { provide: APP_GUARD, useClass: PermessoGuard },
  ],
  exports: [FontePermessi, RepositoryTokenMonouso],
})
export class AccessiModule {}
