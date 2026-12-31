import { Module } from "@nestjs/common";
import { ArchivioModule } from "../../comune/archivio/archivio.module";
import { ServizioMedia } from "./applicazione/servizio-media";
import { RepositoryMedia } from "./dati/repository-media";
import { ContenutiController, FotoFamigliaController } from "./presentazione/contenuti.controller";
import { MediaController } from "./presentazione/media.controller";

// Foto dei bambini, servite con link firmati (PRD cap. 13, NFR-08).
@Module({
  imports: [ArchivioModule],
  controllers: [MediaController, ContenutiController, FotoFamigliaController],
  providers: [ServizioMedia, RepositoryMedia],
  exports: [ServizioMedia],
})
export class MediaModule {}
