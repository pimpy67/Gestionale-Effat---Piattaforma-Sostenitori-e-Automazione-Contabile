import { Module } from "@nestjs/common";
import { ArchivioModule } from "../../comune/archivio/archivio.module";
import { ServizioFotoNotizie } from "./applicazione/servizio-foto-notizie";
import { RepositoryNotizie } from "./dati/repository-notizie";
import { NotizieController } from "./presentazione/notizie.controller";

// Notizie e collegamenti alle newsletter (FR-INF-01).
@Module({ imports: [ArchivioModule], controllers: [NotizieController], providers: [ServizioFotoNotizie, RepositoryNotizie] })
export class NotizieModule {}
