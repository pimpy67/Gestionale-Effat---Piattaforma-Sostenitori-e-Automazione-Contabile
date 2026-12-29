import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { opzioniConfigurazione } from "./comune/configurazione";
import { CodaModule } from "./comune/coda/coda.module";
import { DatabaseModule } from "./comune/database/database.module";
import { OrologioModule } from "./comune/orologio/orologio";
import { AccessiModule } from "./moduli/accessi/accessi.module";
import { BotModule } from "./moduli/bot/bot.module";
import { DonazioniModule } from "./moduli/donazioni/donazioni.module";
import { FamiglieModule } from "./moduli/famiglie/famiglie.module";
import { GestioneImpostazioniModule, ImpostazioniModule } from "./moduli/impostazioni/impostazioni.module";
import { InterventiModule } from "./moduli/interventi/interventi.module";
import { MediaModule } from "./moduli/media/media.module";
import { CatalogoModule } from "./moduli/catalogo/catalogo.module";
import { NotizieModule } from "./moduli/notizie/notizie.module";
import { RichiesteModule } from "./moduli/richieste/richieste.module";
import { SaluteModule } from "./moduli/salute/salute.module";
import { VistaInsiemeModule } from "./moduli/vista-insieme/vista-insieme.module";

// Modulo radice dell'API. I moduli di business (cap. 14.1) si aggiungono qui, uno per cartella di src/moduli.
// AccessiModule registra le guardie globali: ogni route è protetta, salvo quelle segnate @Pubblica().
@Module({
  imports: [ConfigModule.forRoot(opzioniConfigurazione), DatabaseModule, CodaModule, OrologioModule, ImpostazioniModule, AccessiModule, FamiglieModule, MediaModule, CatalogoModule, RichiesteModule, DonazioniModule, InterventiModule, BotModule, NotizieModule, VistaInsiemeModule, GestioneImpostazioniModule, SaluteModule],
})
export class AppModule {}
