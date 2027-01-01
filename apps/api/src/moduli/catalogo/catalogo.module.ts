import { Module } from "@nestjs/common";
import { ArchivioModule } from "../../comune/archivio/archivio.module";
import { AccessiModule } from "../accessi/accessi.module";
import { ServizioCategorie } from "./applicazione/servizio-categorie";
import { ServizioFotoCategorie } from "./applicazione/servizio-foto-categorie";
import { RepositoryCategorie } from "./dati/repository-categorie";
import { CapitoliController } from "./presentazione/capitoli.controller";
import { CategorieController } from "./presentazione/categorie.controller";

// Catalogo: categorie, listino e checklist (PRD FR-CAT-01, FR-INT-03, FR-INT-04).
@Module({
  imports: [AccessiModule, ArchivioModule], // per FontePermessi: chi può vedere le categorie nascoste
  controllers: [CategorieController, CapitoliController],
  providers: [ServizioCategorie, ServizioFotoCategorie, RepositoryCategorie],
  exports: [ServizioCategorie],
})
export class CatalogoModule {}
