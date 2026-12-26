import { Module } from "@nestjs/common";
import { AccessiModule } from "../accessi/accessi.module";
import { ServizioCategorie } from "./applicazione/servizio-categorie";
import { RepositoryCategorie } from "./dati/repository-categorie";
import { CapitoliController } from "./presentazione/capitoli.controller";
import { CategorieController } from "./presentazione/categorie.controller";

// Catalogo: categorie, listino e checklist (PRD FR-CAT-01, FR-INT-03, FR-INT-04).
@Module({
  imports: [AccessiModule], // per FontePermessi: chi può vedere le categorie nascoste
  controllers: [CategorieController, CapitoliController],
  providers: [ServizioCategorie, RepositoryCategorie],
  exports: [ServizioCategorie],
})
export class CatalogoModule {}
