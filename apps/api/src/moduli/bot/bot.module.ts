import { Module } from "@nestjs/common";
import { ArchivioModule } from "../../comune/archivio/archivio.module";
import { AccessiModule } from "../accessi/accessi.module";
import { InterventiModule } from "../interventi/interventi.module";
import { MediaModule } from "../media/media.module";
import { ServizioCollegamenti } from "./applicazione/servizio-collegamenti";
import { ServizioInvii } from "./applicazione/servizio-invii";
import { RepositoryBeneficiari } from "./dati/repository-beneficiari";
import { RepositoryCollegamenti } from "./dati/repository-collegamenti";
import { RepositoryInvii } from "./dati/repository-invii";
import { BotController } from "./presentazione/bot.controller";
import { CollegamentiController } from "./presentazione/collegamenti.controller";

// Il collegamento con il bot social, che resta un sistema separato (FR-BOT-01…06, cap. 11.5).
@Module({
  imports: [ArchivioModule, AccessiModule, InterventiModule, MediaModule],
  controllers: [BotController, CollegamentiController],
  providers: [ServizioCollegamenti, ServizioInvii, RepositoryCollegamenti, RepositoryBeneficiari, RepositoryInvii],
})
export class BotModule {}
