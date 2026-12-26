import { Module } from "@nestjs/common";
import { RepositoryNotizie } from "./dati/repository-notizie";
import { NotizieController } from "./presentazione/notizie.controller";

// Notizie e collegamenti alle newsletter (FR-INF-01).
@Module({ controllers: [NotizieController], providers: [RepositoryNotizie] })
export class NotizieModule {}
